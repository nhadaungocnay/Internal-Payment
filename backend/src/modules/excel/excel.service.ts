import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager } from 'typeorm';
import * as exceljs from 'exceljs';
import { Department } from '../../entities/master-data/Department.entity';
import { Employee } from '../../entities/master-data/Employee.entity';
import { ExpenseCategory } from '../../entities/master-data/ExpenseCategory.entity';
import { ExpenseSubCategory } from '../../entities/master-data/ExpenseSubCategory.entity';
import { Expense } from '../../entities/master-data/Expense.entity';
import { ProductCategory } from '../../entities/master-data/ProductCategory.entity';
import { ProductSubCategory } from '../../entities/master-data/ProductSubCategory.entity';
import { Product } from '../../entities/master-data/Product.entity';
import { Unit } from '../../entities/master-data/Unit.entity';
import { ProductUnit } from '../../entities/master-data/ProductUnit.entity';
import { ApprovalPosition } from '../../entities/master-data/ApprovalPosition.entity';
import { ApprovalTree } from '../../entities/master-data/ApprovalTree.entity';
import { ApprovalDelegation } from '../../entities/master-data/ApprovalDelegation.entity';
import { Period } from '../../entities/budget/Period.entity';
import { Budget } from '../../entities/budget/Budget.entity';
import { BudgetPeriod } from '../../entities/budget/BudgetPeriod.entity';
import { BudgetOwner } from '../../entities/budget/BudgetOwner.entity';

@Injectable()
export class ExcelService {
  constructor(@InjectEntityManager() private readonly em: EntityManager) {}

  private getModelConfig(modelName: string) {
    switch (modelName) {
      case 'department':
        return {
          entity: Department,
          codeField: 'DepartmentCode',
          nameField: 'DepartmentName',
          columns: [
            { header: 'DepartmentCode', key: 'DepartmentCode', width: 20 },
            { header: 'DepartmentName', key: 'DepartmentName', width: 40 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'employee':
        return {
          entity: Employee,
          codeField: 'EmployeeCode',
          nameField: 'EmployeeName',
          columns: [
            { header: 'EmployeeCode', key: 'EmployeeCode', width: 20 },
            { header: 'EmployeeName', key: 'EmployeeName', width: 40 },
            { header: 'Email', key: 'Email', width: 30 },
            { header: 'PhoneNumber', key: 'PhoneNumber', width: 20 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'expense-category':
        return {
          entity: ExpenseCategory,
          codeField: 'CategoryCode',
          nameField: 'CategoryName',
          columns: [
            { header: 'CategoryCode', key: 'CategoryCode', width: 20 },
            { header: 'CategoryName', key: 'CategoryName', width: 40 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'expense-subcategory':
        return {
          entity: ExpenseSubCategory,
          codeField: 'SubCategoryCode',
          nameField: 'SubCategoryName',
          columns: [
            { header: 'CategoryCode', key: 'CategoryCode', width: 20 },
            { header: 'SubCategoryCode', key: 'SubCategoryCode', width: 20 },
            { header: 'SubCategoryName', key: 'SubCategoryName', width: 40 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'expense':
        return {
          entity: Expense,
          codeField: 'ExpenseCode',
          nameField: 'ExpenseName',
          columns: [
            { header: 'SubCategoryCode', key: 'SubCategoryCode', width: 20 },
            { header: 'ExpenseCode', key: 'ExpenseCode', width: 20 },
            { header: 'ExpenseName', key: 'ExpenseName', width: 40 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'product-category':
        return {
          entity: ProductCategory,
          codeField: 'CategoryCode',
          nameField: 'CategoryName',
          columns: [
            { header: 'CategoryCode', key: 'CategoryCode', width: 20 },
            { header: 'CategoryName', key: 'CategoryName', width: 40 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'product-subcategory':
        return {
          entity: ProductSubCategory,
          codeField: 'SubCategoryCode',
          nameField: 'SubCategoryName',
          columns: [
            { header: 'SubCategoryCode', key: 'SubCategoryCode', width: 20 },
            { header: 'SubCategoryName', key: 'SubCategoryName', width: 40 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'product':
        return {
          entity: Product,
          codeField: 'ProductCode',
          nameField: 'ProductName',
          columns: [
            { header: 'ProductCode', key: 'ProductCode', width: 20 },
            { header: 'ProductName', key: 'ProductName', width: 40 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'unit':
        return {
          entity: Unit,
          codeField: 'UnitCode',
          nameField: 'UnitName',
          columns: [
            { header: 'UnitCode', key: 'UnitCode', width: 20 },
            { header: 'UnitName', key: 'UnitName', width: 40 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'product-unit':
        return {
          entity: ProductUnit,
          codeField: 'id',
          nameField: 'ConversionRate',
          columns: [
            { header: 'ProductID', key: 'ProductID', width: 40 },
            { header: 'UnitID', key: 'UnitID', width: 40 },
            { header: 'ConversionRate', key: 'ConversionRate', width: 20 },
          ],
        };
      case 'approval-position':
        return {
          entity: ApprovalPosition,
          codeField: 'PositionCode',
          nameField: 'PositionName',
          columns: [
            { header: 'PositionCode', key: 'PositionCode', width: 20 },
            { header: 'PositionName', key: 'PositionName', width: 40 },
            { header: 'DefaultPriority', key: 'DefaultPriority', width: 15 },
            { header: 'DefaultLimit', key: 'DefaultLimit', width: 20 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'approval-tree':
        return {
          entity: ApprovalTree,
          codeField: 'TreeName',
          nameField: 'TreeName',
          columns: [
            { header: 'TreeName', key: 'TreeName', width: 40 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'approval-delegation':
        return {
          entity: ApprovalDelegation,
          codeField: 'id',
          nameField: 'Reason',
          columns: [
            { header: 'FromEmployeeID', key: 'FromEmployeeID', width: 40 },
            { header: 'ToEmployeeID', key: 'ToEmployeeID', width: 40 },
            { header: 'Reason', key: 'Reason', width: 40 },
          ],
        };
      case 'period':
        return {
          entity: Period,
          codeField: 'PeriodCode',
          nameField: 'PeriodName',
          idField: 'id',
          columns: [
            { header: 'PeriodCode', key: 'PeriodCode', width: 20 },
            { header: 'PeriodName', key: 'PeriodName', width: 40 },
            { header: 'BeginDate', key: 'BeginDate', width: 20 },
            { header: 'EndDate', key: 'EndDate', width: 20 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'budget':
        return {
          entity: Budget,
          codeField: 'BudgetCode',
          nameField: 'BudgetName',
          idField: 'id',
          columns: [
            { header: 'BudgetCode', key: 'BudgetCode', width: 20 },
            { header: 'BudgetName', key: 'BudgetName', width: 40 },
            { header: 'Description', key: 'Description', width: 50 },
            {
              header: 'DefaultBudgetManagerCode',
              key: 'DefaultBudgetManagerCode',
              width: 30,
            },
            {
              header: 'DefaultOverBudgetPolicy',
              key: 'DefaultOverBudgetPolicy',
              width: 30,
            },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'budget-period':
        return {
          entity: BudgetPeriod,
          codeField: 'id',
          nameField: 'id',
          idField: 'id',
          columns: [
            { header: 'PeriodCode', key: 'PeriodCode', width: 20 },
            { header: 'BudgetCode', key: 'BudgetCode', width: 20 },
            { header: 'AllocatedAmount', key: 'AllocatedAmount', width: 20 },
            { header: 'BeginDate', key: 'BeginDate', width: 20 },
            { header: 'EndDate', key: 'EndDate', width: 20 },
            {
              header: 'BudgetManagerCode',
              key: 'BudgetManagerCode',
              width: 30,
            },
            { header: 'OverBudgetPolicy', key: 'OverBudgetPolicy', width: 30 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      case 'budget-owner':
        return {
          entity: BudgetOwner,
          codeField: 'id',
          nameField: 'id',
          idField: 'id',
          columns: [
            { header: 'BudgetCode', key: 'BudgetCode', width: 20 },
            { header: 'DepartmentCode', key: 'DepartmentCode', width: 20 },
            { header: 'StartDate', key: 'StartDate', width: 20 },
            { header: 'EndDate', key: 'EndDate', width: 20 },
            { header: 'Active', key: 'Active', width: 15 },
          ],
        };
      default:
        throw new BadRequestException(
          `Model ${modelName} not supported for excel export`,
        );
    }
  }

  async generateTemplate(modelName: string): Promise<any> {
    const config = this.getModelConfig(modelName);
    const workbook = new exceljs.Workbook();
    const worksheet = workbook.addWorksheet('Template');
    worksheet.columns = config.columns;

    // Add dummy row for reference
    const dummyData: any = {};
    config.columns.forEach((c: any) => {
      dummyData[c.key as string] =
        c.key === 'Active' ? 'TRUE' : `Sample ${c.key}`;
    });
    worksheet.addRow(dummyData);

    if (modelName === 'budget-period') {
      const periods = await this.em.find(Period);
      const wsPeriod = workbook.addWorksheet('Danh mục Period');
      wsPeriod.columns = [
        { header: 'PeriodCode', key: 'PeriodCode', width: 20 },
        { header: 'PeriodName', key: 'PeriodName', width: 40 },
        { header: 'BeginDate', key: 'BeginDate', width: 20 },
        { header: 'EndDate', key: 'EndDate', width: 20 },
      ];
      periods.forEach((p) => wsPeriod.addRow(p));

      const budgets = await this.em.find(Budget);
      const wsBudget = workbook.addWorksheet('Danh mục Budget');
      wsBudget.columns = [
        { header: 'BudgetCode', key: 'BudgetCode', width: 20 },
        { header: 'BudgetName', key: 'BudgetName', width: 40 },
        {
          header: 'DefaultBudgetManagerID',
          key: 'DefaultBudgetManagerID',
          width: 40,
        },
        {
          header: 'DefaultOverBudgetPolicy',
          key: 'DefaultOverBudgetPolicy',
          width: 30,
        },
      ];
      budgets.forEach((b) => wsBudget.addRow(b));

      const employees = await this.em.find(Employee);
      const wsEmp = workbook.addWorksheet('Danh mục Employee');
      wsEmp.columns = [
        { header: 'EmployeeCode', key: 'EmployeeCode', width: 20 },
        { header: 'EmployeeName', key: 'EmployeeName', width: 40 },
      ];
      employees.forEach((e) => wsEmp.addRow(e));
    }

    if (modelName === 'budget-owner') {
      const budgets = await this.em.find(Budget);
      const wsBudget = workbook.addWorksheet('Danh mục Budget');
      wsBudget.columns = [
        { header: 'BudgetCode', key: 'BudgetCode', width: 20 },
        { header: 'BudgetName', key: 'BudgetName', width: 40 },
      ];
      budgets.forEach((b) => wsBudget.addRow(b));

      const depts = await this.em.find(Department);
      const wsDept = workbook.addWorksheet('Danh mục Department');
      wsDept.columns = [
        { header: 'DepartmentCode', key: 'DepartmentCode', width: 20 },
        { header: 'DepartmentName', key: 'DepartmentName', width: 40 },
      ];
      depts.forEach((d) => wsDept.addRow(d));
    }

    return (await workbook.xlsx.writeBuffer()) as any;
  }

  async exportData(modelName: string): Promise<any> {
    const config = this.getModelConfig(modelName);
    const data = await this.em.find(config.entity);
    const workbook = new exceljs.Workbook();
    const worksheet = workbook.addWorksheet('Data');
    worksheet.columns = config.columns;

    // ttnb#421: neutralize spreadsheet formula injection in exported cells.
    const sanitize = (v: any) =>
      typeof v === 'string' && /^[=+\-@]/.test(v) ? `'${v}` : v;
    data.forEach((item) => {
      const row: any = { ...(item as any) };
      for (const key of Object.keys(row)) row[key] = sanitize(row[key]);
      worksheet.addRow(row);
    });

    return (await workbook.xlsx.writeBuffer()) as any;
  }

  async validateImport(modelName: string, fileBuffer: any): Promise<any> {
    const config = this.getModelConfig(modelName);
    const workbook = new exceljs.Workbook();
    await workbook.xlsx.load(fileBuffer);
    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) throw new BadRequestException('Worksheet not found');

    const headers: any = {};
    worksheet.getRow(1).eachCell((cell, colNumber) => {
      let val = '';
      if (typeof cell.text === 'string') {
        val = cell.text;
      } else if (
        typeof cell.value === 'string' ||
        typeof cell.value === 'number' ||
        typeof cell.value === 'boolean'
      ) {
        val = String(cell.value);
      }
      headers[colNumber] = val.trim();
    });

    const rows = [];
    for (let i = 2; i <= worksheet.rowCount; i++) {
      const row = worksheet.getRow(i);
      if (!row.hasValues) continue;

      const payload: any = {};
      const errors: string[] = [];
      let isValid = true;

      row.eachCell((cell, colNumber) => {
        const key = headers[colNumber];
        if (key) {
          let val = cell.value;
          if (val && typeof val === 'object' && 'text' in val) val = val.text;
          if (key === 'Active')
            val = val === 'TRUE' || val === true || val === '1';
          payload[key] = val;
        }
      });

      if (modelName === 'budget') {
        if (payload.DefaultBudgetManagerCode) {
          const emp = await this.em.findOne(Employee, {
            where: { EmployeeCode: payload.DefaultBudgetManagerCode },
          });
          if (emp) payload.DefaultBudgetManagerID = emp.id;
          else {
            isValid = false;
            errors.push(
              `Không tìm thấy BudgetManagerCode: ${payload.DefaultBudgetManagerCode}`,
            );
          }
          delete payload.DefaultBudgetManagerCode;
        }
      } else if (modelName === 'budget-period') {
        let periodId = null,
          budgetId = null;
        if (payload.PeriodCode) {
          const p = await this.em.findOne(Period, {
            where: { PeriodCode: payload.PeriodCode },
          });
          if (p) periodId = p.id;
          else {
            isValid = false;
            errors.push(`Không tìm thấy PeriodCode: ${payload.PeriodCode}`);
          }
        }
        if (payload.BudgetCode) {
          const b = await this.em.findOne(Budget, {
            where: { BudgetCode: payload.BudgetCode },
          });
          if (b) budgetId = b.id;
          else {
            isValid = false;
            errors.push(`Không tìm thấy BudgetCode: ${payload.BudgetCode}`);
          }
        }
        if (payload.BudgetManagerCode) {
          const emp = await this.em.findOne(Employee, {
            where: { EmployeeCode: payload.BudgetManagerCode },
          });
          if (emp) payload.BudgetManagerID = emp.id;
          else {
            isValid = false;
            errors.push(
              `Không tìm thấy BudgetManagerCode: ${payload.BudgetManagerCode}`,
            );
          }
        }
        delete payload.PeriodCode;
        delete payload.BudgetCode;
        delete payload.BudgetManagerCode;

        if (periodId && budgetId) {
          payload.PeriodID = periodId;
          payload.BudgetID = budgetId;
        } else {
          isValid = false;
          if (!payload.PeriodID && !payload.PeriodCode)
            errors.push('Thiếu PeriodCode');
          if (!payload.BudgetID && !payload.BudgetCode)
            errors.push('Thiếu BudgetCode');
        }
      } else if (modelName === 'budget-owner') {
        let budgetId = null,
          departmentId = null;
        if (payload.BudgetCode) {
          const b = await this.em.findOne(Budget, {
            where: { BudgetCode: payload.BudgetCode },
          });
          if (b) budgetId = b.id;
          else {
            isValid = false;
            errors.push(`Không tìm thấy BudgetCode: ${payload.BudgetCode}`);
          }
        }
        if (payload.DepartmentCode) {
          const d = await this.em.findOne(Department, {
            where: { DepartmentCode: payload.DepartmentCode },
          });
          if (d) departmentId = d.id;
          else {
            isValid = false;
            errors.push(
              `Không tìm thấy DepartmentCode: ${payload.DepartmentCode}`,
            );
          }
        }
        delete payload.BudgetCode;
        delete payload.DepartmentCode;

        if (budgetId && departmentId) {
          payload.BudgetID = budgetId;
          payload.DepartmentID = departmentId;
        } else {
          isValid = false;
          if (!payload.BudgetID && !payload.BudgetCode)
            errors.push('Thiếu BudgetCode');
          if (!payload.DepartmentID && !payload.DepartmentCode)
            errors.push('Thiếu DepartmentCode');
        }
      } else if (modelName === 'expense-subcategory') {
        if (payload.CategoryCode) {
          const cat = await this.em.findOne(ExpenseCategory, {
            where: { CategoryCode: payload.CategoryCode },
          });
          if (cat) payload.CategoryID = cat.id;
          else {
            isValid = false;
            errors.push(`Không tìm thấy CategoryCode: ${payload.CategoryCode}`);
          }
          delete payload.CategoryCode;
        }
      } else if (modelName === 'expense') {
        if (payload.SubCategoryCode) {
          const sub = await this.em.findOne(ExpenseSubCategory, {
            where: { SubCategoryCode: payload.SubCategoryCode },
          });
          if (sub) payload.SubCategoryID = sub.id;
          else {
            isValid = false;
            errors.push(
              `Không tìm thấy SubCategoryCode: ${payload.SubCategoryCode}`,
            );
          }
          delete payload.SubCategoryCode;
        }
      }

      // Check required code fields roughly
      if (
        config.codeField &&
        !payload[config.codeField] &&
        !['id', 'id'].includes(config.codeField)
      ) {
        isValid = false;
        errors.push(`Thiếu trường mã: ${config.codeField}`);
      }

      rows.push({
        payload,
        isValid,
        errors,
        originalData: Object.assign({}, payload),
      });
    }
    return rows;
  }

  async confirmImport(modelName: string, validRows: any[]): Promise<any> {
    const config = this.getModelConfig(modelName);
    const repo = this.em.getRepository(config.entity);
    let successCount = 0;
    let errorCount = 0;

    for (const row of validRows) {
      const payload = row.payload || row;
      let existing: any = null;

      if (modelName === 'budget-period') {
        existing = await repo.findOne({
          where: {
            PeriodID: payload.PeriodID,
            BudgetID: payload.BudgetID,
          } as any,
        });
      } else if (modelName === 'budget-owner') {
        existing = await repo.findOne({
          where: {
            BudgetID: payload.BudgetID,
            DepartmentID: payload.DepartmentID,
            StartDate: payload.StartDate || null,
          } as any,
        });
      } else if (payload[config.codeField]) {
        existing = await repo.findOne({
          where: { [config.codeField]: payload[config.codeField] },
        });
      }

      try {
        if (existing) {
          await repo.update(existing[(config as any).idField || 'id'], payload);
        } else {
          const newRecord = repo.create(payload);
          await repo.save(newRecord);
        }
        successCount++;
      } catch (e) {
        errorCount++;
      }
    }
    return { successCount, errorCount };
  }
}
