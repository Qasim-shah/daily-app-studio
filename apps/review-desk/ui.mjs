import { mountReviewed } from '../../studio/file-review.mjs';
import { mount as mountSession } from '../../studio/workbench.mjs';
import { csv } from './common.mjs';

export const mount = app => mountReviewed(mountSession, app, csv);
