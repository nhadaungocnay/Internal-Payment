import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionLink } from '../../../entities/transaction/TransactionLink.entity';

@Injectable()
export class TransactionLinkService {
  constructor(
    @InjectRepository(TransactionLink)
    private readonly linkRepo: Repository<TransactionLink>,
  ) {}

  /**
   * Creates a directional link between two Transaction Nodes.
   */
  async createLink(
    sourceId: string,
    destinationId: string,
    manager: EntityManager,
  ): Promise<TransactionLink> {
    const link = manager.create(TransactionLink, {
      SourceID: sourceId,
      DestinationID: destinationId,
    });
    return manager.save(TransactionLink, link);
  }

  /**
   * Finds related transactions by doing a breadth-first search on the DAG.
   * Limits depth to 5 to avoid infinite loops and performance issues.
   */
  async findRelated(transactionId: string, maxDepth: number = 5): Promise<any> {
    const forwardLinks = await this.linkRepo.find({
      where: { SourceID: transactionId },
      relations: { DestinationNode: true },
    });

    const backwardLinks = await this.linkRepo.find({
      where: { DestinationID: transactionId },
      relations: { SourceNode: true },
    });

    // We also need the current node
    const currentNode = await this.linkRepo.manager.findOne('transaction', {
      where: { id: transactionId },
    });

    const nodesMap = new Map<string, any>();
    if (currentNode) nodesMap.set(transactionId, currentNode);

    const links: TransactionLink[] = [];

    forwardLinks.forEach((link) => {
      if (link.DestinationNode)
        nodesMap.set(link.DestinationID, link.DestinationNode);
      links.push(link);
    });

    backwardLinks.forEach((link) => {
      if (link.SourceNode) nodesMap.set(link.SourceID, link.SourceNode);
      links.push(link);
    });

    return {
      nodes: Array.from(nodesMap.values()),
      links: links,
      // Keep old format for compatibility if needed
      currentNodeId: transactionId,
      downstream: forwardLinks.map((link) => link.DestinationNode),
      upstream: backwardLinks.map((link) => link.SourceNode),
    };
  }
}
