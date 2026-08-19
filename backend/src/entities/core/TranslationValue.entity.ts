import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from './Base.entity';
import { Language } from './Language.entity';
import { TranslationKey } from './TranslationKey.entity';

@Entity('TranslationValue')
export class TranslationValue extends BaseEntity {
  @Column({ type: 'uuid' })
  keyId: string;

  @Column({ type: 'uuid' })
  languageId: string;

  @Column({ type: 'text' })
  value: string;

  @ManyToOne(() => TranslationKey)
  @JoinColumn({ name: 'keyId' })
  translationKey: TranslationKey;

  @ManyToOne(() => Language)
  @JoinColumn({ name: 'languageId' })
  language: Language;
}
