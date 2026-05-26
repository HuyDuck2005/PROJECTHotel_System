import express from 'express';
import { renderPage, getAllData, updatePersonal, updateSystem } from '../controllers/accountSettingController.js';
import { cacheHTML } from '../middlewares/shared/cache.js';

const router = express.Router();

router.get('/page', cacheHTML(10), renderPage);
router.get('/data', getAllData);
router.put('/personal', updatePersonal);
router.put('/system', updateSystem);

export default router;