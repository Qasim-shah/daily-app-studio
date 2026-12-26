import { mount as mountSession } from '../../studio/workbench.mjs';
import { csv } from './common.mjs';

export const mount = app => mountSession(app, csv);
