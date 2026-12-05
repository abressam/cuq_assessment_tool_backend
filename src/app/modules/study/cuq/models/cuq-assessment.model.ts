import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Chatbot } from '../../models/chatbot.model';
import { Study } from '../../models/study.model';
import { StudyParticipant } from '../../participants/models/study-participant.model';
import { CuqAnswerRecord } from '../cuq.constants';

@Table({
  tableName: 'CuqAssessment',
  timestamps: false,
  indexes: [
    {
      unique: true,
      fields: ['participantId', 'chatbotId'],
    },
  ],
})
export class CuqAssessment extends Model {
  @Column({ primaryKey: true, autoIncrement: true, type: DataType.INTEGER })
  declare id: number;

  @ForeignKey(() => Study)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare studyId: number;

  @BelongsTo(() => Study, { onDelete: 'CASCADE' })
  declare study: Study;

  @ForeignKey(() => StudyParticipant)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare participantId: number;

  @BelongsTo(() => StudyParticipant, { onDelete: 'CASCADE' })
  declare participant: StudyParticipant;

  @ForeignKey(() => Chatbot)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare chatbotId: number;

  @BelongsTo(() => Chatbot, { onDelete: 'RESTRICT' })
  declare chatbot: Chatbot;

  @Column({ type: DataType.JSONB, allowNull: false })
  declare answers: CuqAnswerRecord[];

  @Column({ type: DataType.INTEGER, allowNull: false })
  declare positiveScore: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  declare negativeScore: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  declare points: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  declare score: number;

  @Column({ type: DataType.DATE, allowNull: false, defaultValue: DataType.NOW })
  declare submittedAt: Date;
}
