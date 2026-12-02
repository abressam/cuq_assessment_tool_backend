import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'isAdult', async: false })
class IsAdultConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return true;
    }

    const [year, month, day] = value.split('-').map(Number);
    const birthDate = new Date(Date.UTC(year, month - 1, day));
    if (
      birthDate.getUTCFullYear() !== year ||
      birthDate.getUTCMonth() !== month - 1 ||
      birthDate.getUTCDate() !== day
    ) {
      return true;
    }

    const today = new Date();
    let age = today.getUTCFullYear() - year;
    if (
      today.getUTCMonth() < month - 1 ||
      (today.getUTCMonth() === month - 1 && today.getUTCDate() < day)
    ) {
      age -= 1;
    }
    return age >= 18;
  }

  defaultMessage(args: ValidationArguments): string {
    return `${args.property} must be a date at least 18 years ago`;
  }
}

export function IsAdult(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyKey: string | symbol) => {
    registerDecorator({
      target: target.constructor,
      propertyName: String(propertyKey),
      options: validationOptions,
      validator: IsAdultConstraint,
    });
  };
}
