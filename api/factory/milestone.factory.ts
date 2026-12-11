import { MilestoneRequest } from '../DTO/milestone.dto';
import { uniqueSuffix } from '../../test-data/users';

export class MilestoneFactory {
  static create(overrides: MilestoneRequest = {}): MilestoneRequest {
    return {
      title: `milestone-${uniqueSuffix()}`,
      ...overrides,
    };
  }
}
