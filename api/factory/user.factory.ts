import { TestUserCreate } from '../DTO/user.dto';
import { uniqueSuffix } from '../../test-data/users';

export class UserFactory {
  static create(overrides: Partial<TestUserCreate> = {}): TestUserCreate {
    const suffix = uniqueSuffix();
    return {
      username: `qa_auto_${suffix}`,
      email: `qa_auto_${suffix}@example.com`,
      password: 'Test123!',
      must_change_password: false,
      ...overrides,
    };
  }
}
