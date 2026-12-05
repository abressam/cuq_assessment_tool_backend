import { Column, DataType, Model, Table } from 'sequelize-typescript';

@Table({ tableName: 'Chatbot', timestamps: false })
export class Chatbot extends Model {
  @Column({ primaryKey: true, autoIncrement: true, type: DataType.INTEGER })
  declare id: number;

  @Column({ type: DataType.STRING, allowNull: false })
  declare name: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  declare description: string;

  @Column({ type: DataType.STRING, allowNull: false })
  declare url: string;
}
