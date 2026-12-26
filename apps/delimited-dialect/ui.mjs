import { mount as mountTable } from '../../studio/datadesk.mjs';
import { csv } from './common.mjs';

export const mount = app => mountTable(app, csv);
