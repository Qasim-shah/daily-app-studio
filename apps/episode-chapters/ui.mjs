import { mount as mountReview } from '../../studio/cutdesk.mjs';
import { csv } from './common.mjs';

export const mount = app => mountReview(app, csv);
