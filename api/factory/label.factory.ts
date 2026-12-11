import { LabelRequest } from '../DTO/label.dto';
import { uniqueSuffix } from '../../test-data/users';

export class LabelFactory {
  static create(overrides: LabelRequest = {}): LabelRequest {
    return {
      name: `label-${uniqueSuffix()}`,
      color: '#e11d21',
      ...overrides,
    };
  }
}
