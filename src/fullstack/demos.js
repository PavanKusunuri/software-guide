import { OrmDemo, NPlusOneDemo, MigrationDemo, TransactionDemo } from './demosOrm.jsx';
import { UnitDemo, DoublesDemo, PyramidDemo, ComponentDemo, CoverageDemo } from './demosTest.jsx';
import { DockerDemo, PipelineDemo, ConfigDemo, ExpandContractDemo, HostingDemo } from './demosDeploy.jsx';

export const FS_DEMOS = {
  'orm-basics': OrmDemo,
  'n-plus-one': NPlusOneDemo,
  migrations: MigrationDemo,
  'orm-transactions': TransactionDemo,
  'unit-testing': UnitDemo,
  'test-doubles': DoublesDemo,
  'test-pyramid': PyramidDemo,
  'component-testing': ComponentDemo,
  coverage: CoverageDemo,
  docker: DockerDemo,
  'ci-cd': PipelineDemo,
  'config-secrets': ConfigDemo,
  'zero-downtime-migrations': ExpandContractDemo,
  'where-to-deploy': HostingDemo,
};
