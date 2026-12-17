/** Sandbox entry: starts IGNITE and adds the Pocket Chaos jokers. */
import { app } from '../../ignite/main';
import { JokerTable } from './jokers';

if (app) new JokerTable(app).attach();
