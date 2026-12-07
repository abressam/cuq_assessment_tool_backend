import { Column, DataType, Model, Table } from 'sequelize-typescript';

/**
 * One-time password reset tokens. Only a SHA-256 hash of the token is stored, so a
 * database leak does not expose usable reset links.
 */
@Table({
  tableName: 'PasswordResetToken',
  timestamps: false,
})
export class PasswordResetToken extends Model {
  @Column({ primaryKey: true, autoIncrement: true, type: DataType.INTEGER })
  declare id: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  declare userId: number;

  @Column({ type: DataType.STRING(64), allowNull: false, unique: true })
  declare tokenHash: string;

  @Column({ type: DataType.DATE, allowNull: false })
  declare expiresAt: Date;

  @Column({ type: DataType.DATE, allowNull: false })
  declare requestedAt: Date;
}
