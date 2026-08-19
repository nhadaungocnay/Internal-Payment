import { Test, TestingModule } from '@nestjs/testing';
import { SeqGeneratorService } from './seq-generator.service';

describe('SeqGeneratorService', () => {
  let service: SeqGeneratorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SeqGeneratorService],
    }).compile();

    service = module.get<SeqGeneratorService>(SeqGeneratorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should generate sequence correctly with lock', async () => {
    const mockManager = {
      connection: { options: { type: 'postgres' } },
      findOne: jest.fn().mockResolvedValue({
        id: '1',
        TransactionTypeCode: 'REQ',
        CurrentSEQ: 10,
        IncrementSEQ: 1,
      }),
      save: jest.fn().mockResolvedValue(true),
    };

    const seq = await service.generate('1', mockManager as any);
    expect(seq).toBe('REQ-11');
    expect(mockManager.findOne).toHaveBeenCalledWith(expect.any(Function), {
      where: { id: '1' },
      lock: { mode: 'pessimistic_write' },
    });
  });

  it('should throw an error if tx type not found', async () => {
    const mockManager = {
      connection: { options: { type: 'postgres' } },
      findOne: jest.fn().mockResolvedValue(null),
    };

    await expect(service.generate('ERR', mockManager as any)).rejects.toThrow(
      'TransactionType with ID ERR not found',
    );
  });
});
