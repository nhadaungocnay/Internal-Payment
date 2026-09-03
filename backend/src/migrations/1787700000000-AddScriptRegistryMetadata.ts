import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddScriptRegistryMetadata1787700000000 implements MigrationInterface {
  name = 'AddScriptRegistryMetadata1787700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasCategory = await queryRunner.hasColumn(
      'WorkflowScriptRegistry',
      'Category',
    );
    if (!hasCategory) {
      await queryRunner.query(
        `ALTER TABLE "WorkflowScriptRegistry" ADD "Category" varchar(100)`,
      );
    }

    const hasTags = await queryRunner.hasColumn(
      'WorkflowScriptRegistry',
      'Tags',
    );
    if (!hasTags) {
      await queryRunner.query(
        `ALTER TABLE "WorkflowScriptRegistry" ADD "Tags" text`,
      );
    }

    const hasRecipeGroup = await queryRunner.hasColumn(
      'WorkflowScriptRegistry',
      'RecipeGroup',
    );
    if (!hasRecipeGroup) {
      await queryRunner.query(
        `ALTER TABLE "WorkflowScriptRegistry" ADD "RecipeGroup" varchar(100)`,
      );
    }

    const hasRecipeRole = await queryRunner.hasColumn(
      'WorkflowScriptRegistry',
      'RecipeRole',
    );
    if (!hasRecipeRole) {
      await queryRunner.query(
        `ALTER TABLE "WorkflowScriptRegistry" ADD "RecipeRole" varchar(50)`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasRecipeRole = await queryRunner.hasColumn(
      'WorkflowScriptRegistry',
      'RecipeRole',
    );
    if (hasRecipeRole) {
      await queryRunner.query(
        `ALTER TABLE "WorkflowScriptRegistry" DROP COLUMN "RecipeRole"`,
      );
    }

    const hasRecipeGroup = await queryRunner.hasColumn(
      'WorkflowScriptRegistry',
      'RecipeGroup',
    );
    if (hasRecipeGroup) {
      await queryRunner.query(
        `ALTER TABLE "WorkflowScriptRegistry" DROP COLUMN "RecipeGroup"`,
      );
    }

    const hasTags = await queryRunner.hasColumn(
      'WorkflowScriptRegistry',
      'Tags',
    );
    if (hasTags) {
      await queryRunner.query(
        `ALTER TABLE "WorkflowScriptRegistry" DROP COLUMN "Tags"`,
      );
    }

    const hasCategory = await queryRunner.hasColumn(
      'WorkflowScriptRegistry',
      'Category',
    );
    if (hasCategory) {
      await queryRunner.query(
        `ALTER TABLE "WorkflowScriptRegistry" DROP COLUMN "Category"`,
      );
    }
  }
}
