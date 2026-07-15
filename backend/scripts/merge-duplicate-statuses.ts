import { DataSource } from 'typeorm';
import * as path from 'path';

async function mergeDuplicateStatuses() {
  const AppDataSource = new DataSource({
    type: 'postgres',
    host: 'localhost',
    port: 5432,
    username: 'postgres',
    password: 'secretpassword',
    database: 'internal_payment',
    synchronize: false, // DO NOT synchronize here
    logging: false,
    entities: [path.join(__dirname, '../src/entities/**/*.entity{.ts,.js}')],
  });

  try {
    await AppDataSource.initialize();
    console.log('📦 Connected to database.');

    // 1. Find the canonical "Rejected" status
    const statuses = await AppDataSource.query('SELECT * FROM "Status"');
    const rejectedStatus = statuses.find((s: any) => s.StatusCode === 'REJECTED' || s.StatusCode === 'Rejected' || (s.StatusName && s.StatusName.toLowerCase() === 'từ chối' && s.CategoryID));
    
    // Find the one that is definitely the canonical one (e.g. has a CategoryID or is the oldest)
    // Actually we can find by exact code 'Rejected'
    const canonicalRejected = statuses.find((s: any) => s.StatusCode === 'Rejected');

    if (!canonicalRejected) {
      console.log('❌ Could not find canonical Rejected status.');
      process.exit(1);
    }
    
    console.log(`✅ Found canonical status: ${canonicalRejected.StatusName} (ID: ${canonicalRejected.id})`);

    // 2. Find duplicate statuses
    const duplicates = statuses.filter((s: any) => 
      s.id !== canonicalRejected.id && 
      (s.StatusName.toLowerCase() === 'từ chối' || s.StatusCode === 'TỪ_CHỐI' || s.StatusCode === 'TU_CHOI')
    );

    if (duplicates.length === 0) {
      console.log('✅ No duplicates found.');
    } else {
      console.log(`🧹 Found ${duplicates.length} duplicate statuses to merge.`);

      for (const dup of duplicates) {
        console.log(`Merging duplicate: ${dup.StatusName} (ID: ${dup.id})`);

        // 3. Update WorkflowStatus (nodes)
        const updateNodesRes = await AppDataSource.query(
          'UPDATE "WorkflowStatus" SET "StatusID" = $1, "StatusCode" = $2, "StatusName" = $3 WHERE "StatusID" = $4',
          [canonicalRejected.id, canonicalRejected.StatusCode, canonicalRejected.StatusName, dup.id]
        );
        console.log(`   - Updated ${updateNodesRes[1]} WorkflowStatus nodes.`);

        // Also update Transactions if any
        const updateTxRes = await AppDataSource.query(
          'UPDATE "Transaction" SET "StatusID" = $1 WHERE "StatusID" = $2',
          [canonicalRejected.id, dup.id]
        );
        console.log(`   - Updated ${updateTxRes[1]} Transactions.`);

        // 4. Delete the duplicate
        await AppDataSource.query('DELETE FROM "Status" WHERE id = $1', [dup.id]);
        console.log(`   - Deleted duplicate status from DB.`);
      }
    }

    console.log('🎉 Merge completed successfully!');
  } catch (err) {
    console.error('❌ Error:', err);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

mergeDuplicateStatuses();
