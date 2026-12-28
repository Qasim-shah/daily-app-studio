import { mountReviewed } from '../../studio/file-review.mjs';
import { mount as mountTable } from '../../studio/datadesk.mjs';
import { csv } from './common.mjs';

export const mount = app => mountReviewed(mountTable, app, csv);
