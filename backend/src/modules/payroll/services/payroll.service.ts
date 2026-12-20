import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { isUUID } from 'class-validator';
import * as exceljs from 'exceljs';
import { Payroll } from '../../../entities/payroll/Payroll.entity';
import { PayrollDetail } from '../../../entities/payroll/PayrollDetail.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { User } from '../../../entities/core/User.entity';
import { TransactionService } from '../../transaction/services/transaction.service';
import { WorkflowEngineService } from '../../workflow/services/workflow-engine.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { applyDynamicFilters } from '../../../utils/dynamic-query.builder';
import { applyBusinessRls } from '../../../utils/rls.helper';
import { CreatePayrollDto } from '../dto/create-payroll.dto';
import { UpdatePayrollDto } from '../dto/update-payroll.dto';
import { RequestContextStorage } from '../../../common/context/request-context.storage';
import {
  resolveCompanyForPeriod,
  assertUserCompanyMatches,
} from '../../budget/utils/company-period.util';

@Injectable()
export class PayrollService {
  private readonly logger = new Logger(PayrollService.name);

  constructor(
    @InjectRepository(Payroll)
    private readonly payrollRepo: Repository<Payroll>,
    @InjectRepository(PayrollDetail)
    private readonly detailRepo: Repository<PayrollDetail>,
    @InjectRepository(BudgetPeriod)
    private readonly budgetPeriodRepo: Repository<BudgetPeriod>,
    @InjectRepository(Transaction)
    private readonly txRepo: Repository<Transaction>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly transactionService: TransactionService,
    private readonly workflowEngineService: WorkflowEngineService,
    private readonly eventEmitter: EventEmitter2,
    private readonly dataSource: DataSource,
  ) {}

  async create(payload: CreatePayrollDto, user: any) {
    const store = RequestContextStorage.getStore();
    const runInContext = (cb: () => Promise<any>) =>
      store ? RequestContextStorage.run(store, cb) : cb();

    let createdTxNode: any = null;
    let createdByEmployeeId: any = null;
    const result = await runInContext(() =>
      this.dataSource.transaction(async (manager) => {
        let creatorEmployeeId = payload.RequesterID;
        if (!creatorEmployeeId && user.employeeId) {
          creatorEmployeeId = user.employeeId;
        }

        const totalAmount = (payload.Details || []).reduce(
          (sum, d) => sum + (Number(d.Amount) || 0),
          0,
        );

        const payrollTxType = await manager
          .getRepository('TransactionType')
          .findOne({ where: { TransactionTypeCode: 'PAYROLL' } });
        if (!payrollTxType) {
          throw new NotFoundException('TransactionType PAYROLL not found');
        }

        // ttnb#468: header company must match every detail's period
        // company; resolve before creating the transaction node.
        let resolvedCompanyId: string | null = payload.CompanyID || null;
        for (const d of payload.Details || []) {
          if (d.BudgetPeriodID) {
            resolvedCompanyId = await resolveCompanyForPeriod(
              manager,
              resolvedCompanyId,
              d.BudgetPeriodID,
            );
          }
        }

        resolvedCompanyId = await assertUserCompanyMatches(
          manager,
          user.id,
          resolvedCompanyId,
        );

        const txNode = await this.transactionService.createNode(
          payrollTxType.id,
          payload.Title,
          '',
          manager,
          user.id,
          {
            skipTargetEntity: true,
            ApprovalTreeID: payload.ApprovalTreeID,
            CompanyID: resolvedCompanyId,
          },
        );

        const payroll = manager.create(Payroll, {
          Title: payload.Title,
          Description: payload.Description,
          RequesterID: creatorEmployeeId,
          CompanyID: resolvedCompanyId as any,
          TotalAmount: totalAmount,
          TransactionNodeID: txNode.id,
        });

        const savedPayroll = await manager.save(Payroll, payroll);

        if (payload.Details && payload.Details.length > 0) {
          const details = payload.Details.map((d, index) =>
            manager.create(PayrollDetail, {
              PayrollID: savedPayroll.id,
              Description: d.Description,
              BudgetPeriodID: d.BudgetPeriodID,
              Amount: Number(d.Amount) || 0,
              SortOrder: d.SortOrder !== undefined ? d.SortOrder : index + 1,
              BudgetCheckStatus: 'PENDING',
            }),
          );
          await manager.save(PayrollDetail, details);
        }

        // Add creator as watcher
        await this.transactionService.addWatcher(txNode.id, user.id);

        createdTxNode = txNode;
        createdByEmployeeId = creatorEmployeeId;

        return {
          id: savedPayroll.id,
          TransactionNodeID: txNode.id,
          TotalAmount: totalAmount,
          TotalAmountText: savedPayroll.TotalAmountText,
        };
      }),
    );
    // ttnb#478: emit only after the creating transaction has committed.
    if (createdTxNode) {
      this.eventEmitter.emit('notify.SYS_TX_CREATED', {
        eventCode: 'SYS_TX_CREATED',
        transactionId: createdTxNode.id,
        transaction: createdTxNode,
        context: {
          RequesterID: createdByEmployeeId,
          Title: payload.Title,
        },
      });
    }
    return result;
  }

  async findAll(query: any, user: any) {
    const page = Math.max(parseInt(query?.page as string, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(query?.limit as string, 10) || 10, 1),
      100,
    );
    const skip = (page - 1) * limit;

    const qb = this.payrollRepo
      .createQueryBuilder('payroll')
      .leftJoinAndSelect('payroll.TransactionNode', 'tx')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'ws')
      .leftJoinAndSelect('ws.Status', 'st')
      .leftJoinAndSelect('st.Category', 'stCat')
      .leftJoinAndSelect('payroll.Requester', 'emp')
      .orderBy('payroll.CreatedAt', 'DESC')
      .skip(skip)
      .take(limit);

    if (query?.search) {
      qb.andWhere(
        '(payroll.Title LIKE :search OR tx.TransactionSEQ LIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    if (query?.filters) {
      applyDynamicFilters(qb, query.filters, 'payroll');
    }

    applyBusinessRls(qb, user, {
      txAlias: 'tx',
      ownerColumn: 'RequesterID',
      ownerAlias: 'payroll',
    });

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  async findOne(id: string, user: any) {
    const isIdUuid = isUUID(id);
    const qb = this.payrollRepo
      .createQueryBuilder('payroll')
      .leftJoinAndSelect('payroll.Details', 'details')
      .leftJoinAndSelect('details.BudgetPeriod', 'bp')
      .leftJoinAndSelect('bp.Budget', 'budget')
      .leftJoinAndSelect('bp.Period', 'period')
      .leftJoinAndSelect('payroll.TransactionNode', 'tx')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'ws')
      .leftJoinAndSelect('ws.Status', 'st')
      .leftJoinAndSelect('st.Category', 'stCat')
      .leftJoinAndSelect('tx.CurrentAssignee', 'assignee')
      .leftJoinAndSelect('payroll.Requester', 'emp')
      .orderBy('details.SortOrder', 'ASC');

    if (isIdUuid) {
      qb.where('payroll.id = :id OR payroll.TransactionNodeID = :id', { id });
    } else {
      qb.where('tx.TransactionSEQ = :id', { id });
    }

    applyBusinessRls(qb, user, {
      txAlias: 'tx',
      ownerColumn: 'RequesterID',
      ownerAlias: 'payroll',
    });

    const payroll = await qb.getOne();
    if (!payroll) {
      throw new NotFoundException('Payroll record not found');
    }

    // Exclude confidential BudgetCheckMessage from detail payload
    if (payroll.Details) {
      payroll.Details = payroll.Details.map((d) => {
        const copy: any = { ...d };
        delete copy.BudgetCheckMessage;
        return copy;
      });
    }

    return payroll;
  }

  async update(id: string, payload: UpdatePayrollDto, user: any) {
    const isIdUuid = isUUID(id);
    const existing = await this.payrollRepo.findOne({
      where: isIdUuid
        ? [{ id }, { TransactionNodeID: id }]
        : [{ TransactionNode: { TransactionSEQ: id } }],
      relations: { TransactionNode: { WorkflowStatusNode: true } },
    });

    if (!existing) {
      throw new NotFoundException('Payroll record not found');
    }

    const ws = existing.TransactionNode?.WorkflowStatusNode;
    const props = ws?.PropertiesJSON
      ? typeof ws.PropertiesJSON === 'string'
        ? JSON.parse(ws.PropertiesJSON)
        : ws.PropertiesJSON
      : {};

    if (props.editable === false) {
      throw new BadRequestException(
        'Phiếu lương ở trạng thái không thể chỉnh sửa',
      );
    }

    const store = RequestContextStorage.getStore();
    const runInContext = (cb: () => Promise<any>) =>
      store ? RequestContextStorage.run(store, cb) : cb();

    return runInContext(() =>
      this.dataSource.transaction(async (manager) => {
        if (payload.Title !== undefined) existing.Title = payload.Title;
        if (payload.Description !== undefined)
          existing.Description = payload.Description;
        if (payload.RequesterID !== undefined)
          existing.RequesterID = payload.RequesterID;

        if (payload.Details !== undefined) {
          // Soft delete old details
          await manager.delete(PayrollDetail, { PayrollID: existing.id });

          const totalAmount = (payload.Details || []).reduce(
            (sum, d) => sum + (Number(d.Amount) || 0),
            0,
          );
          existing.TotalAmount = totalAmount;

          const newDetails = payload.Details.map((d, index) =>
            manager.create(PayrollDetail, {
              PayrollID: existing.id,
              Description: d.Description,
              BudgetPeriodID: d.BudgetPeriodID,
              Amount: Number(d.Amount) || 0,
              SortOrder: d.SortOrder !== undefined ? d.SortOrder : index + 1,
            }),
          );
          await manager.save(PayrollDetail, newDetails);
        }

        return manager.save(Payroll, existing);
      }),
    );
  }

  async submit(id: string, transitionId: string, user: any) {
    const isIdUuid = isUUID(id);
    const payroll = await this.payrollRepo.findOne({
      where: isIdUuid
        ? [{ id }, { TransactionNodeID: id }]
        : [{ TransactionNode: { TransactionSEQ: id } }],
    });

    if (!payroll) {
      throw new NotFoundException('Payroll record not found');
    }

    const result = await this.workflowEngineService.executeTransition(
      payroll.TransactionNodeID,
      transitionId,
      {},
      user,
    );

    return {
      statusCode: 200,
      message: 'Gửi duyệt bảng lương thành công',
      data: result,
    };
  }

  async delete(id: string, user: any) {
    const isIdUuid = isUUID(id);
    const payroll = await this.payrollRepo.findOne({
      where: isIdUuid
        ? [{ id }, { TransactionNodeID: id }]
        : [{ TransactionNode: { TransactionSEQ: id } }],
    });

    if (!payroll) {
      throw new NotFoundException('Payroll record not found');
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.softDelete(PayrollDetail, { PayrollID: payroll.id });
      await manager.softDelete(Payroll, { id: payroll.id });
    });

    return { statusCode: 200, message: 'Xóa phiếu lương thành công' };
  }

  async exportTemplate(): Promise<exceljs.Buffer> {
    const workbook = new exceljs.Workbook();

    // Sheet 1: PhanBoLuong
    const sheet1 = workbook.addWorksheet('PhanBoLuong');
    sheet1.columns = [
      { header: 'STT', key: 'STT', width: 10 },
      { header: 'Nội dung', key: 'Description', width: 35 },
      { header: 'Mã Kỳ Ngân Sách', key: 'BudgetPeriodCode', width: 25 },
      { header: 'Tên Kỳ Ngân Sách', key: 'BudgetPeriodName', width: 35 },
      { header: 'Số tiền', key: 'Amount', width: 20 },
      { header: 'Ghi chú', key: 'Notes', width: 30 },
    ];
    sheet1.getRow(1).font = { bold: true };

    // Sheet 2: DanhSachKyNganSach (Look up without balances)
    const sheet2 = workbook.addWorksheet('DanhSachKyNganSach');
    sheet2.columns = [
      { header: 'Mã Kỳ Ngân Sách', key: 'BudgetPeriodCode', width: 25 },
      { header: 'Tên Kỳ Ngân Sách', key: 'BudgetPeriodName', width: 35 },
      { header: 'Ngân sách / Phòng ban', key: 'BudgetName', width: 30 },
    ];
    sheet2.getRow(1).font = { bold: true };

    const activePeriods = await this.budgetPeriodRepo.find({
      where: { Active: true },
      relations: { Budget: true },
      order: { BudgetPeriodCode: 'ASC' },
    });

    for (const bp of activePeriods) {
      sheet2.addRow({
        BudgetPeriodCode: bp.BudgetPeriodCode || bp.id,
        BudgetPeriodName: bp.BudgetPeriodName || '',
        BudgetName: bp.Budget?.BudgetName || '',
      });
    }

    return workbook.xlsx.writeBuffer();
  }

  async importExcel(fileBuffer: Buffer, user: any) {
    const workbook = new exceljs.Workbook();
    await workbook.xlsx.load(fileBuffer as any);

    const sheet1 =
      workbook.getWorksheet('PhanBoLuong') || workbook.worksheets[0];
    if (!sheet1) {
      throw new BadRequestException('Không tìm thấy Sheet phân bổ lương');
    }

    const rowCount = sheet1.rowCount - 1; // Exclude header
    if (rowCount > 1000) {
      throw new BadRequestException(
        'Vượt quá giới hạn 1000 dòng/phiếu cho Payroll',
      );
    }

    const activePeriods = await this.budgetPeriodRepo.find({
      where: { Active: true },
      relations: { Budget: true },
    });

    const periodCodeMap = new Map<string, BudgetPeriod>();
    for (const bp of activePeriods) {
      if (bp.BudgetPeriodCode) {
        periodCodeMap.set(String(bp.BudgetPeriodCode).trim(), bp);
      }
      periodCodeMap.set(String(bp.id).trim(), bp);
    }

    const rows: any[] = [];
    const errors: { row: number; field: string; message: string }[] = [];

    sheet1.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // Skip header

      const stt = row.getCell(1).value;
      const description = row.getCell(2).value;
      const budgetPeriodCodeRaw = row.getCell(3).value;
      const budgetPeriodName = row.getCell(4).value;
      const amountRaw = row.getCell(5).value;
      const notes = row.getCell(6).value;

      if (!description && !budgetPeriodCodeRaw && !amountRaw) {
        return; // Empty row
      }

      const toCellString = (val: any): string => {
        if (val == null) return '';
        if (typeof val === 'object' && 'text' in val)
          return String(val.text ?? '');
        return String(val).trim();
      };

      const codeStr = toCellString(budgetPeriodCodeRaw);
      const amount = Number(amountRaw) || 0;
      const bp = periodCodeMap.get(codeStr);

      const rowData: any = {
        rowNumber,
        SortOrder: Number(stt) || rowNumber - 1,
        Description: toCellString(description),
        BudgetPeriodCode: codeStr,
        BudgetPeriodName: toCellString(budgetPeriodName),
        Amount: amount,
        BudgetPeriodID: bp ? bp.id : null,
        Notes: toCellString(notes),
        warning: false,
        warningMessage: '',
      };

      if (!rowData.Description) {
        errors.push({
          row: rowNumber,
          field: 'Description',
          message: 'Nội dung chi lương không được để trống',
        });
      }

      if (!codeStr) {
        errors.push({
          row: rowNumber,
          field: 'BudgetPeriodCode',
          message: 'Mã kỳ ngân sách không được để trống',
        });
      } else if (!bp) {
        errors.push({
          row: rowNumber,
          field: 'BudgetPeriodCode',
          message: `Mã kỳ ngân sách '${codeStr}' không tồn tại hoặc không hoạt động`,
        });
      } else {
        // Name check for warning
        if (
          rowData.BudgetPeriodName &&
          bp.BudgetPeriodName &&
          rowData.BudgetPeriodName !== bp.BudgetPeriodName
        ) {
          rowData.warning = true;
          rowData.warningMessage = `Tên trong file '${rowData.BudgetPeriodName}' khác tên trong hệ thống '${bp.BudgetPeriodName}'. Hệ thống sẽ dùng theo Mã kỳ.`;
        }
      }

      if (amount <= 0) {
        errors.push({
          row: rowNumber,
          field: 'Amount',
          message: 'Số tiền chi lương phải lớn hơn 0',
        });
      }

      rows.push(rowData);
    });

    return {
      totalRows: rows.length,
      validCount: rows.filter((r) => r.BudgetPeriodID && r.Amount > 0).length,
      rows,
      errors,
    };
  }
}
