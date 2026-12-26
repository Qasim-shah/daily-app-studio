import { mount as mountReview } from '../../studio/planboard.mjs';
import { csv } from './common.mjs';

export const mount = app => mountReview(app, csv);
