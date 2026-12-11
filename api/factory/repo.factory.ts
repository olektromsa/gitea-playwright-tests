import { RepoRequest } from '../DTO/repo.dto';
import { uniqueSuffix } from '../../test-data/users';

export class RepoFactory {
  static create(overrides: Partial<RepoRequest> = {}): RepoRequest {
    return {
      name: `repo_${uniqueSuffix()}`,
      default_branch: 'main',
      description: 'Created by API tests',
      private: false,
      ...overrides,
    };
  }
}
