import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Study } from '../../models/study.model';
import {
  ChatbotExperience,
  ParticipantAgeGroup,
} from '../participant.constants';

@Table({ tableName: 'StudyParticipant', timestamps: false })
export class StudyParticipant extends Model {
  @Column({ primaryKey: true, autoIncrement: true, type: DataType.INTEGER })
  declare id: number;

  @ForeignKey(() => Study)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare studyId: number;

  @BelongsTo(() => Study, { onDelete: 'CASCADE' })
  declare study: Study;

  @Column({ type: DataType.STRING(64), allowNull: false, unique: true })
  declare tokenHash: string;

  @Column({ type: DataType.INTEGER, allowNull: false })
  declare sequenceIndex: number;

  @Column({ type: DataType.JSONB, allowNull: false })
  declare chatbotOrder: number[];

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  declare consentAccepted: boolean;

  @Column({ type: DataType.TEXT, allowNull: false })
  declare consentTerm: string;

  @Column({ type: DataType.DATE, allowNull: false })
  declare consentAcceptedAt: Date;

  @Column({
    type: DataType.ENUM(...Object.values(ParticipantAgeGroup)),
    allowNull: true,
  })
  declare ageGroup: ParticipantAgeGroup | null;

  @Column({
    type: DataType.ENUM(...Object.values(ChatbotExperience)),
    allowNull: true,
  })
  declare chatbotExperience: ChatbotExperience | null;
}
