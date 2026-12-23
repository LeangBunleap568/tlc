const express = require('express');
const { requireAdmin } = require('../middlewares/auth');
const admin = require('../controllers/adminController');
const reels = require('../controllers/reelController');
const { receivePhotos, uploadPhotos, receiveVideo, uploadVideo } = require('../controllers/uploadController');

const router = express.Router();

// Every route in this file is for admins only
// (requireAdmin answers 401 when nobody is signed in, 403 when the user is not an admin)
router.use(requireAdmin);

// Product photos (form-data, field "images") and reel videos (form-data, field "video")
router.post('/uploads', receivePhotos, uploadPhotos);
router.post('/uploads/video', receiveVideo, uploadVideo);

router.get('/dashboard', admin.dashboard);
router.get('/reports', admin.reports);
router.get('/reports/orders.csv', admin.ordersCsv);

router.get('/orders', admin.listOrders);
router.get('/orders/:orderNo', admin.getOrder);
router.put('/orders/:orderNo/status', admin.changeOrderStatus);
router.put('/orders/:orderNo/deliverer', admin.assignDeliverer);
router.post('/orders/:orderNo/delivery-failed', admin.deliveryFailed);
router.put('/orders/:orderNo/proof', admin.setProof);
router.post('/orders/:orderNo/payment/confirm', admin.confirmPayment);
router.post('/orders/:orderNo/payment/refund', admin.refundPayment);
router.get('/payments/bakong', admin.bakongStatus);

router.get('/deliverers', admin.listDeliverers);
router.post('/deliverers', admin.createDeliverer);
router.put('/deliverers/:id', admin.updateDeliverer);
router.delete('/deliverers/:id', admin.deleteDeliverer);
router.post('/deliverers/:id/telegram', admin.delivererTelegramLink);
router.delete('/deliverers/:id/telegram', admin.delivererTelegramUnlink);

router.get('/users', admin.listUsers);
router.put('/users/:id/role', admin.setUserRole);
router.delete('/users/:id', admin.deleteUser);

router.put('/settings', admin.updateSettings);
router.get('/districts', admin.listDistricts);
router.put('/districts/:id', admin.updateDistrict);

router.get('/contents', admin.listContents);
router.post('/contents', admin.createContent);
router.put('/contents/:id', admin.updateContent);
router.delete('/contents/:id', admin.deleteContent);

router.put('/variants/:id/stock', admin.setStock);

// Style Reels. Keep '/reels/order' above '/reels/:id', or ':id' would match the word "order"
router.get('/reels', reels.getAllReels);
router.post('/reels', reels.createReel);
router.put('/reels/order', reels.setReelOrder);
router.put('/reels/:id', reels.updateReel);
router.delete('/reels/:id', reels.deleteReel);

module.exports = router;
