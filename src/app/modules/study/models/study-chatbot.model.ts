import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { Chatbot } from './chatbot.model';
import { Study } from './study.model';

@Table({ tableName: 'StudyChatbot', timestamps: false })
export class StudyChatbot extends Model {
  @ForeignKey(() => Study)
  @Column({ primaryKey: true, type: DataType.INTEGER, allowNull: false })
  declare studyId: number;

  @BelongsTo(() => Study, { onDelete: 'CASCADE' })
  declare study: Study;

  @ForeignKey(() => Chatbot)
  @Column({ primaryKey: true, type: DataType.INTEGER, allowNull: false })
  declare chatbotId: number;

  @BelongsTo(() => Chatbot, { onDelete: 'RESTRICT' })
  declare chatbot: Chatbot;
}
