import { DataSource } from 'typeorm';
import { Payment } from './src/entities/advance-payment/Payment.entity';
import * as dotenv from 'dotenv';
dotenv.config();

const ds = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [__dirname + '/src/entities/**/*.entity.ts'],
});

async function run() {
  await ds.initialize();
  const qb = ds.getRepository(Payment)
      .createQueryBuilder('pmt')
      .leftJoinAndSelect('pmt.TransactionNode', 'tx')
      .leftJoinAndSelect('tx.WorkflowStatusNode', 'wfs')
      .leftJoinAndSelect('wfs.Status', 'status')
      .where('pmt.id = :id', { id: '4853df38-1bfd-497f-8e7a-7c41715578c9' });
      
  const pmt = await qb.getOne();
  console.log(JSON.stringify(pmt?.TransactionNode, null, 2));
  process.exit(0);
}
run();
