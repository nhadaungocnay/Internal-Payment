import { PartialType } from '@nestjs/swagger';
import { CreateExpenseSubCategoryDto } from './create-expense-sub-category.dto';

export class UpdateExpenseSubCategoryDto extends PartialType(
  CreateExpenseSubCategoryDto,
) {}
