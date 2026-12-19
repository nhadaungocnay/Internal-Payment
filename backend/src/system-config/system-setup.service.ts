import {
  Injectable,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { User } from '../entities/core/User.entity';
import { Role } from '../entities/core/Role.entity';
import { UserRole } from '../entities/core/UserRole.entity';
import { SystemConfig } from '../entities/core/SystemConfig.entity';
import { Company } from '../entities/core/Company.entity';
import * as bcrypt from 'bcrypt';
import { CreateSetupDto } from './dto/create-setup.dto';

@Injectable()
export class SystemSetupService {
  constructor(
    private dataSource: DataSource,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Role) private roleRepo: Repository<Role>,
  ) {}

  async checkSetupStatus() {
    // Check if there's any user with ADMIN role
    const adminRole = await this.roleRepo.findOne({
      where: { RoleCode: 'ADMIN' },
    });
    if (!adminRole) {
      return { needsSetup: true };
    }

    const count = await this.dataSource
      .getRepository(UserRole)
      .count({ where: { RoleID: adminRole.id } });

    const hasAdmin = count > 0;
    return { needsSetup: !hasAdmin };
  }

  async executeSetup(dto: CreateSetupDto) {
    // ttnb#417: first-run setup is disabled unless the operator explicitly
    // enables it (ALLOW_SETUP=true) for the install window.
    if (process.env.ALLOW_SETUP !== 'true') {
      throw new ForbiddenException(
        'Setup bị khóa. Đặt ALLOW_SETUP=true để cài đặt lần đầu.',
      );
    }
    const status = await this.checkSetupStatus();
    if (!status.needsSetup) {
      throw new BadRequestException(
        'Hệ thống đã được cài đặt. Không thể chạy lại Setup Wizard.',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      // Re-check inside the transaction: a concurrent initialize may have
      // committed an ADMIN assignment since the outer check.
      const adminRoleAgain = await manager.findOne(Role, {
        where: { RoleCode: 'ADMIN' },
      });
      if (adminRoleAgain) {
        const assigned = await manager.count(UserRole, {
          where: { RoleID: adminRoleAgain.id },
        });
        if (assigned > 0) {
          throw new BadRequestException(
            'Hệ thống đã được cài đặt. Không thể chạy lại Setup Wizard.',
          );
        }
      }

      // 1. Create or get ADMIN role
      let adminRole = await manager.findOne(Role, {
        where: { RoleCode: 'ADMIN' },
      });
      if (!adminRole) {
        adminRole = manager.create(Role, {
          RoleCode: 'ADMIN',
          RoleName: 'System Administrator',
        });
        await manager.save(Role, adminRole);
      }

      // 2. Create User
      const hashedPassword = await bcrypt.hash(dto.adminPassword, 10);
      const adminUser = manager.create(User, {
        Username: dto.adminUsername?.toLowerCase(),
        PasswordHash: hashedPassword,
        Email: dto.adminEmail,
        DisplayName: dto.adminDisplayName || dto.adminUsername,
        Active: true,
      });
      await manager.save(User, adminUser);

      // 3. Assign Role
      const userRole = manager.create(UserRole, {
        UserID: adminUser.id,
        RoleID: adminRole.id,
      });
      await manager.save(UserRole, userRole);

      // 4. Create default company record (ttnb#389 multi-company)
      let company = await manager.findOne(Company, {
        where: { CompanyCode: 'MAIN' },
      });
      if (!company) {
        company = manager.create(Company, {
          CompanyCode: 'MAIN',
          CompanyName: dto.companyName,
          Currency: dto.defaultCurrency || 'VND',
          TimezoneOffset: 7,
          Active: true,
        });
        company = await manager.save(Company, company);
      }

      // 5. Save Company Settings
      const configs = [
        { key: 'COMPANY_ID', value: company.id, type: 'string' },
        { key: 'COMPANY_NAME', value: dto.companyName, type: 'string' },
        {
          key: 'DEFAULT_CURRENCY',
          value: dto.defaultCurrency || 'VND',
          type: 'string',
        },
        { key: 'TIMEZONE_OFFSET', value: '7', type: 'string' },
        { key: 'SMTP_HOST', value: dto.smtpHost || '', type: 'string' },
        { key: 'SMTP_PORT', value: dto.smtpPort || '', type: 'string' },
        { key: 'SMTP_SECURE', value: 'false', type: 'string' },
        { key: 'SMTP_USER', value: dto.smtpUser || '', type: 'string' },
        { key: 'SMTP_PASS', value: dto.smtpPass || '', type: 'string' },
        {
          key: 'SMTP_FROM_NAME',
          value: 'Hệ thống Thanh toán Nội bộ',
          type: 'string',
        },
        {
          key: 'REQUEST_FILTER',
          value:
            '[{"key":"tx.StatusName","label":"Trạng thái","type":"select","options":[{"label":"MUA HÀNG","value":"MUA HÀNG"},{"label":"Đã duyệt hoàn thành","value":"Đã duyệt hoàn thành"},{"label":"Từ chối","value":"Từ Chối"}],"defaultOp":"in"},{"key":"req.BuyerID","label":"Người mua hàng","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"req.BudgetPeriodID","label":"Nguồn ngân sách","type":"api-select","apiUrl":"/v1/budgets/periods","labelField":"BudgetPeriodName","valueField":"id","defaultOp":"in"},{"key":"req.ApprovalTreeID","label":"Cây phê duyệt","type":"api-select","apiUrl":"/approval/trees?isTemplate=false&ApprovalTreeType=DEPARTMENT","labelField":"TreeName","valueField":"id","defaultOp":"in"},{"key":"req.TotalAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
          type: 'JSON',
        },
        {
          key: 'PAYMENT_FILTER',
          value:
            '[{"key":"tx.StatusName","label":"Trạng thái","type":"api-select","apiUrl":"/workflow/status","labelField":"StatusName","valueField":"StatusName","defaultOp":"in"},{"key":"pmt.PaymentType","label":"Loại thanh toán","type":"api-select","apiUrl":"/v1/transaction-types?TargetEntity=Payment&includeInactive=true","labelField":"PaymentBehavior","valueField":"PaymentBehavior","defaultOp":"in"},{"key":"pmt.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"pmt.TotalAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
          type: 'JSON',
        },
        {
          key: 'ADVANCE_FILTER',
          value:
            '[{"key":"tx.StatusName","label":"Trạng thái","type":"select","options":[{"label":"MUA HÀNG","value":"MUA HÀNG"},{"label":"Đã duyệt hoàn thành","value":"Đã duyệt hoàn thành"},{"label":"Từ chối","value":"Từ Chối"}],"defaultOp":"in"},{"key":"adv.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"adv.AdvanceAmount","label":"Tổng tiền (>=)","type":"number","defaultOp":"gte"}]',
          type: 'JSON',
        },
        {
          key: 'ADVANCE_REFUND_FILTER',
          value:
            '[{"key":"tx.StatusName","label":"Trạng thái","type":"select","options":[{"label":"MUA HÀNG","value":"MUA HÀNG"},{"label":"Đã duyệt hoàn thành","value":"Đã duyệt hoàn thành"},{"label":"Từ chối","value":"Từ Chối"}],"defaultOp":"in"},{"key":"refund.AdvanceID","label":"Phiếu tạm ứng","type":"api-select","apiUrl":"/v1/advance","labelField":"Title","valueField":"id","defaultOp":"in"},{"key":"refund.RequesterID","label":"Người đề xuất","type":"api-select","apiUrl":"/org/employees","labelField":"EmployeeName","valueField":"id","defaultOp":"in"},{"key":"refund.Amount","label":"Số tiền (>=)","type":"number","defaultOp":"gte"}]',
          type: 'JSON',
        },
        {
          key: 'EMPLOYEE_REQUIRED_WHITELIST',
          value: 'ADMIN,SYSTEM',
          type: 'string',
        },
        {
          key: 'EMPLOYEE_REQUIRED_WHITELIST_READ',
          value: 'ADMIN,CFO',
          type: 'string',
        },
      ];

      for (const conf of configs) {
        if (conf.value) {
          let systemConfig = await manager.findOne(SystemConfig, {
            where: { ConfigKey: conf.key },
          });
          if (!systemConfig) {
            systemConfig = manager.create(SystemConfig, {
              ConfigKey: conf.key,
            });
          }
          systemConfig.ConfigValue = conf.value;
          systemConfig.DataType = conf.type;
          await manager.save(SystemConfig, systemConfig);
        }
      }

      return { success: true, message: 'Cài đặt hệ thống thành công' };
    });
  }
}
