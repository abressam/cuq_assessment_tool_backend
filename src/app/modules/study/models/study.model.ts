import { User } from '@app/modules/user/models/user.model';
import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import {
  StudyDesignType,
  StudyLanguage,
} from '../dtos/requests/create-study-req.dto';

@Table({ tableName: 'Study', timestamps: false })
export class Study extends Model {
  @Column({ primaryKey: true, autoIncrement: true, type: DataType.INTEGER })
  declare id: number;

  @Column({ type: DataType.STRING, allowNull: false })
  declare title: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  declare description: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  declare objective: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  declare consentTerm: string;

  @Column({
    type: DataType.ENUM(...Object.values(StudyDesignType)),
    allowNull: false,
  })
  declare designType: StudyDesignType;

  @Column({
    type: DataType.ENUM(...Object.values(StudyLanguage)),
    allowNull: false,
  })
  declare language: StudyLanguage;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
  declare randomizeItems: boolean;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
  declare collectDemographics: boolean;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
  declare includeSus: boolean;

  @Column({ type: DataType.STRING(64), allowNull: false, unique: true })
  declare shareToken: string;

  @ForeignKey(() => User)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare userId: number;

  @BelongsTo(() => User, { onDelete: 'CASCADE' })
  declare user: User;
}
