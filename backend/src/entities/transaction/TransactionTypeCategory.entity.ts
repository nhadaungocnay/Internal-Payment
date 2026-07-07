import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('TransactionTypeCategory')
export class TransactionTypeCategory {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'CategoryCode', type: 'varchar', length: 255 })
  CategoryCode: string;

  @Column({
    name: 'CategoryName',
    type: 'nvarchar',
    length: 500,
    nullable: true,
  })
  CategoryName: string;
}
