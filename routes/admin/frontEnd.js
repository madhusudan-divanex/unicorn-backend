import express from 'express'
import { verify } from '../../middleware/verify.js'
import {
  aboutDataController, addAboutFeatureController, addBlog, addFeatureController, addFrontendSupportController, addHowItWorkController, addPartnerCategoryController, addReviewController, cmsController, deleteAboutFeatureContoller, deleteBlog, deleteFeatureContoller, deleteHowItWorkController, deletePartnerCategoryContoller, deleteReviewContoller, generalDataController, getAboutFeaturesController, getAboutUsDataController, getAllFeaturesController, getAllReviewsController, getBlogCategory, getBlogData, getBlogs, getCmsController, getFeatureByIdContoroller, getFrontendSupportController, getGeneralDataController, getHomeDataController, getHowItWorkController, getPartnerCategorysController, getPartnerDataController,
  homeDataController, partnerDataController, updateAboutFeatureContoller, updateBlog, updateFeatureContoller, updateHowItWorkController, updatePartnerCategoryContoller, updateReviewContoller
} from '../../controller/frontEndController.js'
import frontend from '../../middleware/frontEnd.js'
import checkPermission from '../../middleware/checkPermission.js'

const frontEndData = express.Router()
frontEndData.get("/blog/category", getBlogCategory)
frontEndData.post('/general-data', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'reviewImg', maxCount: 1 },
  { name: 'featureImg', maxCount: 1 },
  { name: 'faqImg', maxCount: 1 },
  { name: 'contactImg', maxCount: 1 }]), generalDataController)
frontEndData.get('/get-general-data', getGeneralDataController)
frontEndData.post('/about-data', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'aboutPhoto', maxCount: 1 },
  { name: 'aboutInfoImage', maxCount: 1 },
  { name: 'aboutSectionPhoto', maxCount: 1 }
]), aboutDataController)
frontEndData.get('/get-about', getAboutUsDataController)
frontEndData.post('/add-review', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'image', maxCount: 1 }]), addReviewController)
frontEndData.get('/get-reviews', getAllReviewsController)
frontEndData.put('/update-review', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'image', maxCount: 1 }]), updateReviewContoller)
frontEndData.delete('/delete-review/:id', verify, checkPermission("frontendData"), deleteReviewContoller)

frontEndData.post('/add-feature', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'icon', maxCount: 1 }]), addFeatureController)
frontEndData.get('/get-features', getAllFeaturesController)
frontEndData.get('/get-feature-data/:id', getFeatureByIdContoroller)
frontEndData.put('/update-feature', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'icon', maxCount: 1 }]), updateFeatureContoller)
frontEndData.delete('/delete-feature/:id', verify, checkPermission("frontendData"), deleteFeatureContoller)

frontEndData.get('/get-home-data', getHomeDataController)
frontEndData.post('/home-data', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'image', maxCount: 1 },
  { name: 'img', maxCount: 10 }]), homeDataController)

frontEndData.get('/get-partner-data', getPartnerDataController)
frontEndData.post('/partner-data', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'image', maxCount: 1 },
])
  , partnerDataController)
frontEndData.post('/about-feature', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'icon', maxCount: 1 },
]), addAboutFeatureController)
frontEndData.put('/update-about-feature', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'icon', maxCount: 1 },
]), updateAboutFeatureContoller)
frontEndData.get('/get-about-feature', getAboutFeaturesController)
frontEndData.delete('/delete-about-feature/:id', verify, checkPermission("frontendData"), deleteAboutFeatureContoller)
frontEndData.post('/frontend-support', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'image', maxCount: 1 },]), addFrontendSupportController)

frontEndData.get('/get-frontend-support', getFrontendSupportController)

frontEndData.post('/how-it-work', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'image', maxCount: 1 },]), addHowItWorkController)

frontEndData.get('/how-it-work', getHowItWorkController)
frontEndData.put('/how-it-work', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'image', maxCount: 1 },]), updateHowItWorkController)
frontEndData.delete('/how-it-work/:id', verify, checkPermission("frontendData"), deleteHowItWorkController)

//  Who can partner with us
frontEndData.post('/partner-category', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'image', maxCount: 1 },
]), addPartnerCategoryController)
frontEndData.put('/update-partner-category', verify, checkPermission("frontendData"), frontend.fields([
  { name: 'image', maxCount: 1 },
]), updatePartnerCategoryContoller)
frontEndData.get('/get-partner-category', getPartnerCategorysController)
frontEndData.delete('/delete-partner-category/:id', verify, checkPermission("frontendData"), deletePartnerCategoryContoller)
frontEndData.post('/cms-data'.verify, checkPermission("frontendData"), cmsController)
frontEndData.get('/get-cms-data', getCmsController)

frontEndData.post("/blog/add", verify, checkPermission("frontendData"), frontend.single("image"), addBlog);

frontEndData.get("/blog/all", getBlogs);

frontEndData.get("/blog/:id", getBlogData);


frontEndData.put("/blog/update/:id", verify, checkPermission("frontendData"), frontend.single("image"), updateBlog);

frontEndData.delete("/blog/delete/:id", verify, checkPermission("frontendData"), deleteBlog);
export { frontEndData }