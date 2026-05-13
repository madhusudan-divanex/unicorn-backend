import AboutFeature from "../models/frontend/AboutFeature.js";
import AboutUs from "../models/frontend/AboutUs.js";
import Blog from "../models/frontend/Blogs.js";
import CMS from "../models/frontend/Cms.js";
import Feature from "../models/frontend/Feature.js";
import FrontendSupport from "../models/frontend/FrontendSupport.js";
import General from "../models/frontend/General.js";
import Home from "../models/frontend/Home.js";
import HowItWork from "../models/frontend/HowWorks.js";
import Partner from "../models/frontend/Partner.js";
import PartnerCategory from "../models/frontend/PartnerCategory.js";
import PartnerFeature from "../models/frontend/PartnerFeature.js";
import Review from "../models/frontend/Review.js";
import fs from 'fs'
import path from 'path'

async function generalDataController(req, res) {
    const {
        orgName,
        orgDesc,
        copyright,
        hindiCopyright,
        featureSubHeading,
        faqDesc,
        reviewDesc,
        hindiOrgName,
        hindiOrgDesc,
        hindiFeatureSubHeading,
        hindiFaqDesc,
        hindiReviewDesc,
        aboutPageHeading,
        aboutPageSubHeading,
        aboutPageHindiHeading,
        aboutPageHindiSubHeading,
        blogPageHeading,
        blogPageSubHeading,
        blogPageHindiHeading,
        blogPageHindiSubHeading,
        footerHeading,
        footerHindiHeading,
        footerSubHeading,
        footerSubHindiHeading,
        featureHeading,
        featureHindiHeading,
    } = req.body;

    const reviewPhoto = req.files["reviewImg"] ? req.files["reviewImg"][0] : null;
    const faqPhoto = req.files["faqImg"] ? req.files["faqImg"][0] : null;
    const contactPhoto = req.files["contactImg"] ? req.files["contactImg"][0] : null;
    const featurePhoto = req.files["featureImg"] ? req.files["featureImg"][0] : null;
    const contactInfo = JSON.parse(req.body.contactInfo)
    const testimonial = JSON.parse(req.body.testimonial)
    const socialNetwork = JSON.parse(req.body.socialNetwork)
    const statusCounter = JSON.parse(req.body.statusCounter)
    try {
        const isExist = await General.findOne();

        const updatedData = {
            orgName,
            orgDesc,
            contactInfo, statusCounter,
            socialNetwork,
            featureSubHeading,
            featureHeading,
            featureHindiHeading,
            testimonial,
            aboutPageHeading,
            aboutPageSubHeading,
            aboutPageHindiHeading,
            aboutPageHindiSubHeading,
            blogPageHeading,
            blogPageSubHeading,
            blogPageHindiHeading,
            blogPageHindiSubHeading,
            copyright,
            hindiCopyright,
            faqDesc,
            reviewDesc,
            hindiOrgName,
            hindiOrgDesc,
            hindiFeatureSubHeading,
            hindiFaqDesc,
            hindiReviewDesc,
            footerHeading,
            footerHindiHeading,
            footerSubHeading,
            footerSubHindiHeading
        };

        if (reviewPhoto) updatedData.reviewImg = reviewPhoto.path;
        if (featurePhoto) updatedData.featureImg = featurePhoto.path;
        if (faqPhoto) updatedData.faqImg = faqPhoto.path;
        if (contactPhoto) updatedData.contactImg = contactPhoto.path;

        if (isExist) {
            if (reviewPhoto && isExist.reviewImg) {
                const oldReviewPath = isExist.reviewImg;
                if (fs.existsSync(oldReviewPath)) {
                    fs.unlinkSync(oldReviewPath);
                }
            }

            if (featurePhoto && isExist.featureImg) {
                const oldFeaturePath = isExist.featureImg;
                if (fs.existsSync(oldFeaturePath)) {
                    fs.unlinkSync(oldFeaturePath);
                }
            }
            if (faqPhoto && isExist.faqImg) {
                const oldFeaturePath = isExist.faqImg;
                if (fs.existsSync(oldFeaturePath)) {
                    fs.unlinkSync(oldFeaturePath);
                }
            }

            if (contactPhoto && isExist.faqImg) {
                const oldFeaturePath = isExist.faqImg;
                if (fs.existsSync(oldFeaturePath)) {
                    fs.unlinkSync(oldFeaturePath);
                }
            }

            const updatedGeneral = await General.findByIdAndUpdate(isExist._id, updatedData, { new: true });
            if (updatedGeneral) {
                return res.status(200).json({ message: "Data updated", success: true });
            }

            return res.status(200).json({ message: "Data not updated", success: false });
        }

        // Create new document
        const addGeneral = await General.create(updatedData);
        if (addGeneral) {
            return res.status(200).json({ message: "Data created", success: true });
        }

        return res.status(200).json({ message: "Data not created", success: false });

    } catch (error) {
        if (reviewPhoto && reviewPhoto.path) {
            const newReviewPath = reviewPhoto.path;
            if (fs.existsSync(newReviewPath)) {
                fs.unlinkSync(newReviewPath);
            }
        }
        if (featurePhoto && featurePhoto.path) {
            const newFeaturePath = featurePhoto.path;
            if (fs.existsSync(newFeaturePath)) {
                fs.unlinkSync(newFeaturePath);
            }
        }
        if (contactPhoto && contactPhoto.path) {
            const newFeaturePath = contactPhoto.path;
            if (fs.existsSync(newFeaturePath)) {
                fs.unlinkSync(newFeaturePath);
            }
        }
        if (faqPhoto && faqPhoto.path) {
            const newFeaturePath = faqPhoto.path;
            if (fs.existsSync(newFeaturePath)) {
                fs.unlinkSync(newFeaturePath);
            }
        }
        console.error(error);
        return res.status(500).json({ message: error.message, success: false });
    }
}

async function getGeneralDataController(req, res) {
    try {
        const isExist = await General.findOne().lean()
        if (isExist) {
            return res.status(200).json({ message: "data fetched", generalData: isExist, success: true })
        }
        return res.status(200).json({ message: "data not found", success: false })
    } catch (error) {
        return res.status(500).json({ message: error.message, success: false })
    }
}

async function aboutDataController(req, res) {
    try {
        const files = req.files;
        const findOne = await AboutUs.findOne().sort({ createdAt: -1 });
        const aboutUsId = findOne ? findOne._id : '';

        // Parse JSON strings with proper error handling
        let platFormWorkData = [];
        let platFormUserData = [];
        // Process modernPeople array
        const modernPeopleData = [];
        const aboutUsData = {
            aboutHeading: req.body.aboutHeading,
            aboutDesc: req.body.aboutDesc,
            hindiAboutHeading: req.body.hindiAboutHeading,
            hindiAboutDesc: req.body.hindiAboutDesc,
            aboutPhoto: files.aboutPhoto?.[0]?.path || findOne?.aboutPhoto || '',
            aboutInfo: {
                image: files.aboutInfoImage?.[0]?.path || findOne?.aboutInfo?.image || '',
                heading: req.body.aboutInfoHeading,
                desc: req.body.aboutInfoDesc,
                hindiHeading: req.body.hindiAboutInfoHeading,
                hindiDesc: req.body.hindiAboutInfoDesc,
            },

            quoteHeading: req.body.quoteHeading,
            platFormWorkHeading: req.body.platFormWorkHeading,
            platFormWork: platFormWorkData,
            platFormUser: platFormUserData,
            modernPlatForm: req.body.modernPlatForm,
            hindiModernPlatForm: req.body.hindiModernPlatForm,
            hindiQuoteHeading: req.body.hindiQuoteHeading,
            hindiPlatFormWorkHeading: req.body.hindiPlatFormWorkHeading,
            modernPeople: JSON.parse(req.body.modernPeople),
            aboutSection: {
                photo: files.aboutSectionPhoto?.[0]?.path || findOne?.aboutSection?.photo || '',
                heading: req.body.aboutSectionHeading,
                hindiHeading: req.body.hindiAboutSectionHeading
            },
            coreValueHeading: req.body.coreValueHeading,
            coreValueHindiHeading: req.body.coreValueHindiHeading,
        };

        let aboutUs;

        if (aboutUsId) {
            aboutUs = await AboutUs.findByIdAndUpdate(aboutUsId, aboutUsData, {
                new: true,
                runValidators: true
            });

            if (!aboutUs) {
                return res.status(404).json({ success: false, message: 'AboutUs document not found' });
            }

            return res.status(200).json({ success: true, message: 'AboutUs updated successfully', data: aboutUs });
        } else {
            // Create new
            aboutUs = new AboutUs(aboutUsData);
            await aboutUs.save();
            return res.status(201).json({ success: true, message: 'AboutUs created successfully', data: aboutUs });
        }
    } catch (error) {
        console.error('Error in aboutDataController:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process AboutUs data',
            error: error.message
        });
    }
}
async function getAboutUsDataController(req, res) {
    try {
        const isExist = await AboutUs.findOne()
        if (isExist) {
            return res.status(200).json({ message: "data fetched", aboutData: isExist, success: true })
        }
        return res.status(200).json({ message: "data not found", success: false })
    } catch (error) {
        return res.status(500).json({ message: error.message, success: false })
    }
}

//              Review or testimonial
async function addReviewController(req, res) {
    const img = req.files["image"] ? req.files["image"][0] : null;
    try {
        const { reviewDesc, hindiReviewDesc, reviewUser, type, locationHindi, locationEnglish } = req.body;

        if (!img || !reviewDesc || !reviewUser || !type) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        const newReview = new Review({ image: img.path, reviewDesc, hindiReviewDesc, reviewUser, type, locationHindi, locationEnglish });
        const savedReview = await newReview.save();

        return res.status(200).json({ message: 'Review added successfully', data: savedReview, success: true });
    } catch (error) {
        if (img && fs.existsSync(img.path)) {
            fs.unlinkSync(img.path);
        }
        console.error('Error adding review:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};
const getAllReviewsController = async (req, res) => {
    try {
        const reviews = await Review.find().sort({ createdAt: -1 });
        return res.status(200).json({ message: "review fetched", reviews, success: true });
    } catch (error) {
        console.error('Error fetching reviews:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};
const updateReviewContoller = async (req, res) => {
    const img = req.files["image"] ? req.files["image"][0] : null;
    try {
        const { reviewDesc, reviewUser, hindiReviewDesc, id, type, locationHindi, locationEnglish } = req.body;

        const updatedData = {
            reviewDesc,
            reviewUser,
            type, locationHindi, locationEnglish,
            hindiReviewDesc
        };

        if (img) {
            updatedData.image = img.path;
        }

        const updatedReview = await Review.findByIdAndUpdate(id, updatedData, {
            new: true,
            runValidators: true,
        });

        if (!updatedReview) {
            return res.status(200).json({ message: 'Review not found', success: false });
        }

        return res.status(200).json({ message: 'Review updated', data: updatedReview, success: true });
    } catch (error) {
        if (img && fs.existsSync(img.path)) {
            fs.unlinkSync(img.path);
        }
        console.error('Error updating review:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

const deleteReviewContoller = async (req, res) => {
    try {
        const { id } = req.params;
        const isExist = await Review.findById(id)
        const deletedReview = await Review.findByIdAndDelete(id);
        if (isExist && fs.existsSync(isExist.image)) {
            fs.unlinkSync(isExist.image);
        }
        if (!deletedReview) {
            return res.status(200).json({ message: 'Review not found', success: false });
        }

        return res.status(200).json({ message: 'Review deleted successfully', success: true });
    } catch (error) {
        console.error('Error deleting review:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};
//          Feature

// Add Feature
const addFeatureController = async (req, res) => {
    const iconImage = req.files["icon"] ? req.files["icon"][0] : null;
    try {
        const { subHeading, heading, description, hindiSubHeading, hindiHeading, hindiDescription } = req.body;
        if (!iconImage || !subHeading || !heading || !description) {
            return res.status(200).json({ message: 'All fields are required', success: false });
        }
        const newFeature = Feature.create({ icon: iconImage.path, subHeading, heading, description, hindiSubHeading, hindiHeading, hindiDescription });
        return res.status(200).json({ message: 'Feature added successfully', data: newFeature, success: true });
    } catch (error) {
        if (iconImage && fs.existsSync(iconImage.path)) {
            fs.unlinkSync(iconImage.path);
        }
        console.error('Error adding feature:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

// Get All Features
const getAllFeaturesController = async (req, res) => {
    try {
        const features = await Feature.find().sort({ createdAt: -1 });
        return res.status(200).json({ message: "Features fetched successfully", features, success: true });
    } catch (error) {
        console.error('Error fetching features:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

// Get Feature by ID
const getFeatureByIdContoroller = async (req, res) => {
    try {
        const { id } = req.params;
        const feature = await Feature.findById(id);
        if (!feature) {
            return res.status(200).json({ message: 'Feature not found', success: false });
        }
        return res.status(200).json({ message: 'Feature fetched successfully', data: feature, success: true });
    } catch (error) {
        console.error('Error fetching feature:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

// Update Feature
const updateFeatureContoller = async (req, res) => {
    const iconImage = req.files["icon"] ? req.files["icon"][0] : null;
    try {
        const { subHeading, heading, description, hindiSubHeading, hindiHeading, hindiDescription, id } = req.body;

        const existingFeature = await Feature.findById(id);
        if (!existingFeature) {
            return res.status(200).json({ message: 'Feature not found', success: false });
        }

        if (iconImage && existingFeature.icon) {
            const oldPath = existingFeature.icon;
            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }
        const updatedData = {
            subHeading,
            heading,
            description,
            hindiSubHeading, hindiHeading, hindiDescription

        };
        if (iconImage) updatedData.icon = iconImage.path || existingFeature.icon
        const updatedFeature = await Feature.findByIdAndUpdate(id, updatedData, {
            new: true,
            runValidators: true
        });

        return res.status(200).json({ message: 'Feature updated successfully', data: updatedFeature, success: true });
    } catch (error) {
        if (iconImage && fs.existsSync(iconImage.path)) {
            fs.unlinkSync(iconImage.path);
        }
        console.error('Error updating feature:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

// Delete Feature
const deleteFeatureContoller = async (req, res) => {
    try {
        const { id } = req.params;
        const isExist = await Feature.findById(id)
        if (!isExist) {
            return res.status(200).json({ message: 'Feature not found', success: false });
        }
        const feature = await Feature.findByIdAndDelete(id);

        if (feature.icon && fs.existsSync(feature.icon)) {
            fs.unlinkSync(feature.icon);
        }

        return res.status(200).json({ message: 'Feature deleted successfully', success: true });
    } catch (error) {
        console.error('Error deleting feature:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

const homeDataController = async (req, res) => {
    const uploadedFilePaths = [];
    try {
        // Safely access header image
        const headerImg = req.files?.['image']?.[0];
        if (headerImg?.path) uploadedFilePaths.push(headerImg.path);

        // Safely access testimonial images
        const testimonialImgs = req.files?.['img'] || [];
        testimonialImgs.forEach(file => {
            if (file?.path) uploadedFilePaths.push(file.path);
        });

        const {
            featureHeading,
            featureDesc,
            hindiFeatureHeading,
            hindiFeatureDesc,
        } = req.body;

        const demoAccount = JSON.parse(req.body.demoAccount || '{}');
        const testimonial = JSON.parse(req.body.testimonial || '[]');
        const accountInfo = JSON.parse(req.body.accountInfo || '{}');
        const header = JSON.parse(req.body.header || '{}');
        const faq = JSON.parse(req.body.faq || '{}');

        const existingData = await Home.findOne();

        // Delete old header image if replaced
        if (
            existingData &&
            headerImg?.path &&
            existingData.header?.image &&
            headerImg.path !== existingData.header.image
        ) {
            deleteFile(existingData.header.image);
        }

        const homeData = {
            featureHeading,
            featureDesc,
            hindiFeatureHeading,
            hindiFeatureDesc,
            header: {
                image: headerImg?.path || header?.image || existingData?.header?.image || '',
                heading: header?.heading || existingData?.header?.heading || '',
                subHeading: header?.subHeading || existingData?.header?.subHeading || '',
                hindiHeading: header?.hindiHeading || existingData?.header?.hindiHeading || '',
                hindiSubHeading: header?.hindiSubHeading || existingData?.header?.hindiSubHeading || '',
            },
            accountInfo,
            demoAccount,
            testimonial: testimonial.map((t, i) => ({
                heading: t.heading,
                subHeading: t.subHeading,
                img: testimonialImgs?.[i]?.path || t.img || existingData?.testimonial?.[i]?.img || ''
            })),
            faq
        };

        let result;

        if (existingData) {
            result = await Home.findByIdAndUpdate(existingData._id, homeData, {
                new: true,
                runValidators: true
            });
        } else {
            const newHome = new Home(homeData);
            result = await newHome.save();
        }

        return res.status(200).json({
            message: existingData ? 'Home updated successfully' : 'Home created successfully',
            data: result,
            success: true
        });

    } catch (error) {
        // Clean up uploaded files if error
        uploadedFilePaths.forEach((filePath) => {
            if (filePath) deleteFile(filePath);
        });

        console.error('Error in homeDataController:', error);
        return res.status(500).json({
            message: 'Failed to process Home data',
            error: error.message
        });
    }
};

async function getHomeDataController(req, res) {
    try {
        const isExist = await Home.findOne()
        if (isExist) {
            return res.status(200).json({ message: "data fetched", homeData: isExist, success: true })
        }
        return res.status(200).json({ message: "data not found", success: false })
    } catch (error) {
        return res.status(500).json({ message: error.message, success: false })
    }
}

const getPartnerDataController = async (req, res) => {
    try {
        const data = await Partner.findOne() || {}; // Assuming only one home data document
        return res.status(200).json({ success: true, partnerData: data });
    } catch (err) {
        res.status(500).json({ success: false, message: "Server Error", error: err.message });
    }
};



const partnerDataController = async (req, res) => {
    // List to track uploaded files for cleanup
    const uploadedFilePaths = [];

    try {
        const {
            heading,
            featureHeading,
            featureDesc,
            testimonialHeading,
            testimonialSubHeading,
            weHeading,
            howWorksHeading,
            hindiHeading,
            hindiFeatureHeading,
            hindiFeatureDesc,
            hindiTestimonialHeading,
            hindiTestimonialSubHeading,
            hindiWeHeading,
            hindiHowWorksHeading,
        } = req.body;
        const statusCounter = JSON.parse(req.body.statusCounter)

        // Grab uploaded files and collect paths
        const uploadedHeaderImage = req.files?.['image']?.[0]?.path || null;

        const existingData = await Partner.findOne();

        // Delete old images if replaced
        if (existingData) {
            if (uploadedHeaderImage && uploadedHeaderImage !== existingData.header?.image) {
                deleteFile(existingData.header.image);
            }
        }
        const newData = {
            header: {
                image: uploadedHeaderImage || existingData?.header?.image || '',
                heading: heading || existingData?.header?.heading || '',
                hindiHeading: hindiHeading || existingData?.header?.hindiHeading || '',
            },
            featureHeading,
            featureDesc, statusCounter,
            testimonialHeading,
            testimonialSubHeading,
            weHeading,
            howWorksHeading,
            hindiFeatureHeading,
            hindiFeatureDesc,
            hindiTestimonialHeading,
            hindiTestimonialSubHeading,
            hindiWeHeading,
            hindiHowWorksHeading,
        };

        let result;
        if (existingData) {
            result = await Partner.findByIdAndUpdate(existingData._id, newData, { new: true });
        } else {
            result = await Partner.create(newData);
        }

        return res.status(200).json({
            message: existingData ? "Data updated" : "Data created",
            success: true,
            data: result
        });

    } catch (err) {
        // 🔥 Cleanup uploaded files on error
        uploadedFilePaths.forEach(filePath => {
            deleteFile(filePath);
        });

        console.error('Error in partnerDataController:', err);
        return res.status(500).json({
            success: false,
            message: "Error saving data",
            error: err.message
        });
    }
};

//              frontend
async function addFrontendSupportController(req, res) {
    const img = req.files["image"] ? req.files["image"][0] : null;
    try {
        const { name, email, message } = req.body;

        if (!img || !name || !email || !message) {
            return res.status(200).json({ message: 'All fields are required' });
        }

        const newSupport = FrontendSupport.create({ image: img.path, name, email, message });
        if (newSupport) {
            return res.status(200).json({ message: 'form send successfully', success: true });
        }
        return res.status(200).json({ message: 'form not send', success: false });
    } catch (error) {
        if (img && fs.existsSync(img.path)) {
            fs.unlinkSync(img.path);
        }
        console.error('Error adding review:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};
const getFrontendSupportController = async (req, res) => {
    try {
        const support = await FrontendSupport.find().sort({ createdAt: -1 }) || [];
        return res.status(200).json({ message: "review fetched", support, success: true });
    } catch (error) {
        console.error('Error fetching support:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

//              how it work
async function addHowItWorkController(req, res) {
    const img = req.files["image"] ? req.files["image"][0] : null;
    try {
        const { heading, subHeading, hindiHeading, hindiSubHeading, type } = req.body;

        if (!img || !heading || !subHeading || !type) {
            return res.status(200).json({ message: 'All fields are required' });
        }

        const newWork = HowItWork.create({ image: img.path, hindiHeading, hindiSubHeading, heading, subHeading, type });
        if (newWork) {
            return res.status(200).json({ message: 'work added successfully', success: true });
        }
        return res.status(200).json({ message: 'work not added', success: false });
    } catch (error) {
        if (img && fs.existsSync(img.path)) {
            fs.unlinkSync(img.path);
        }
        console.error('Error adding review:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};
const getHowItWorkController = async (req, res) => {
    try {
        const work = await HowItWork.find().sort({ createdAt: -1 }) || [];
        return res.status(200).json({ message: "review fetched", workData: work, success: true });
    } catch (error) {
        console.error('Error fetching support:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};
async function updateHowItWorkController(req, res) {
    const img = req.files["image"] ? req.files["image"][0] : null;
    try {
        const { id, heading, subHeading, type, hindiHeading, hindiSubHeading, image } = req.body;

        if (!heading || !subHeading || !type || !id) {
            return res.status(200).json({ message: 'All fields are required' });
        }
        const isExist = await HowItWork.findById(id)
        if (!isExist) {
            return res.status(200).json({ message: 'work data not found', success: false });
        }
        if (img && fs.existsSync(isExist.image)) {
            fs.unlinkSync(isExist.image);
        }

        const newWork = await HowItWork.findByIdAndUpdate(
            id,
            {
                image: img ? img.path : image,
                heading,
                subHeading, hindiHeading, hindiSubHeading,
                type
            },
            { new: true }
        );

        if (newWork) {
            return res.status(200).json({ message: 'Work updated successfully', success: true });
        }
        return res.status(200).json({ message: 'Work not updated', success: false });

    } catch (error) {
        if (img && fs.existsSync(img.path)) {
            fs.unlinkSync(img.path);
        }
        console.error('Error adding review:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};
const deleteHowItWorkController = async (req, res) => {
    const id = req.params.id
    try {
        const isExist = await HowItWork.findById(id)
        if (!isExist) {
            return res.status(200).json({ message: 'work not found', success: false });
        }
        const work = await HowItWork.findByIdAndDelete(id)
        return res.status(200).json({ message: "data deleted", workData: work, success: true });
    } catch (error) {
        console.error('Error fetching work:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

//         Partner Feature

// Add Feature
const addAboutFeatureController = async (req, res) => {
    const featureImg = req.files["icon"] ? req.files["icon"][0] : null;
    try {
        const { subHeading, heading, hindiHeading, hindiSubHeading, } = req.body;
        if (!featureImg || !subHeading || !heading) {
            return res.status(200).json({ message: 'All fields are required', success: false });
        }
        console.log(req.body, featureImg);
        const newFeature = AboutFeature.create({ icon: featureImg.path, subHeading, heading, hindiHeading, hindiSubHeading, });
        if (newFeature) {

            return res.status(200).json({ message: 'Feature added successfully', data: newFeature, success: true });
        } else {
            return res.status(200).json({ message: 'Feature not added', success: false });
        }
    } catch (error) {
        if (featureImg && fs.existsSync(featureImg.path)) {
            fs.unlinkSync(featureImg.path);
        }
        console.error('Error adding feature:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

// Get All Features
const getAboutFeaturesController = async (req, res) => {
    try {
        const features = await AboutFeature.find().sort({ createdAt: -1 });
        return res.status(200).json({ message: "Features fetched successfully", features, success: true });
    } catch (error) {
        console.error('Error fetching features:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

// Update Feature
const updateAboutFeatureContoller = async (req, res) => {
    const featureImg = req.files["icon"] ? req.files["icon"][0] : null;
    try {
        const { subHeading, heading, hindiHeading, hindiSubHeading, id } = req.body;

        const existingFeature = await AboutFeature.findById(id);
        if (!existingFeature) {
            return res.status(200).json({ message: 'Feature not found', success: false });
        }

        if (featureImg && existingFeature.icon) {
            const oldPath = existingFeature.icon;
            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }
        const updatedData = {
            subHeading, heading, hindiHeading, hindiSubHeading,
        };
        if (featureImg) updatedData.icon = featureImg.path || existingFeature.icon
        const updatedFeature = await AboutFeature.findByIdAndUpdate(id, updatedData, {
            new: true,
            runValidators: true
        });

        return res.status(200).json({ message: 'Feature updated successfully', data: updatedFeature, success: true });
    } catch (error) {
        if (featureImg && fs.existsSync(featureImg.path)) {
            fs.unlinkSync(featureImg.path);
        }
        console.error('Error updating feature:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

// Delete Feature
const deleteAboutFeatureContoller = async (req, res) => {
    try {
        const { id } = req.params;
        const isExist = await AboutFeature.findById(id)

        if (!isExist) {
            return res.status(200).json({ message: 'Feature not found', success: false });
        }
        if (isExist.icon && fs.existsSync(isExist.icon)) {
            fs.unlinkSync(isExist.icon);
        }
        const feature = await AboutFeature.findByIdAndDelete(id);

        return res.status(200).json({ message: 'Feature deleted successfully', success: true });
    } catch (error) {
        console.error('Error deleting feature:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

//         Who Can Partner With Us

// Add Category
const addPartnerCategoryController = async (req, res) => {
    const categoryImg = req.files["image"] ? req.files["image"][0] : null;
    try {
        const { subHeading, headinghindiSubHeading, hindiHeading, } = req.body;
        if (!categoryImg || !subHeading || !heading) {
            return res.status(200).json({ message: 'All fields are required', success: false });
        }
        const newCategory = PartnerCategory.create({
            image: categoryImg.path, hindiSubHeading,
            hindiHeading, subHeading, heading
        });
        return res.status(200).json({ message: 'Category added successfully', data: newCategory, success: true });
    } catch (error) {
        if (categoryImg && fs.existsSync(categoryImg.path)) {
            fs.unlinkSync(categoryImg.path);
        }
        console.error('Error adding category:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

// Get All Categorys
const getPartnerCategorysController = async (req, res) => {
    try {
        const categorys = await PartnerCategory.find().sort({ createdAt: -1 });
        return res.status(200).json({ message: "Categorys fetched successfully", partnerCategory: categorys, success: true });
    } catch (error) {
        console.error('Error fetching categorys:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

// Update Category
const updatePartnerCategoryContoller = async (req, res) => {
    const categoryImg = req.files["image"] ? req.files["image"][0] : null;
    try {
        const { subHeading, heading, type, hindiSubHeading,
            hindiHeading,
            value, id } = req.body;

        const existingCategory = await PartnerCategory.findById(id);
        if (!existingCategory) {
            return res.status(200).json({ message: 'Category not found', success: false });
        }

        if (categoryImg && existingCategory.image) {
            const oldPath = existingCategory.image;
            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }
        const updatedData = {
            subHeading,
            heading,
            hindiSubHeading,
            hindiHeading,
        };
        if (categoryImg) updatedData.image = categoryImg.path || existingCategory.image
        const updatedCategory = await PartnerCategory.findByIdAndUpdate(id, updatedData, {
            new: true,
            runValidators: true
        });

        return res.status(200).json({ message: 'Category updated successfully', data: updatedCategory, success: true });
    } catch (error) {
        if (categoryImg && fs.existsSync(categoryImg.path)) {
            fs.unlinkSync(categoryImg.path);
        }
        console.error('Error updating category:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};

// Delete Category
const deletePartnerCategoryContoller = async (req, res) => {
    try {
        const { id } = req.params;
        const isExist = await PartnerCategory.findById(id)

        if (!isExist) {
            return res.status(200).json({ message: 'Category not found', success: false });
        }
        if (isExist.image && fs.existsSync(isExist.image)) {
            fs.unlinkSync(isExist.image);
        }
        const category = await PartnerCategory.findByIdAndDelete(id);
        return res.status(200).json({ message: 'Category deleted successfully', success: true });
    } catch (error) {
        console.error('Error deleting category:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
};
//      cms
async function cmsController(req, res) {
    const { page, content, hindiContent } = req.body;
    try {

        if (!page || !content) {
            return res.status(200).json({ message: 'Page and content are required', success: false });
        }
        const existingCms = await CMS.findOne({ page });
        let result;
        if (existingCms) {
            result = await CMS.findByIdAndUpdate(existingCms._id, { content, hindiContent }, { new: true });
        } else {
            result = await CMS.create({ page, content, hindiContent });
        }
        return res.status(200).json({ message: 'CMS data saved successfully', data: result, success: true });
    } catch (error) {
        console.error('Error in cmsController:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
}
async function getCmsController(req, res) {
    const page = req.query.page
    try {
        if (page) {
            const cmsData = await CMS.findOne({ page }) || {};
            return res.status(200).json({ message: 'CMS data fetched successfully', cmsData, success: true });
        }
        else {
            const cmsData = await CMS.find() || [];
            return res.status(200).json({ message: 'CMS data fetched successfully', cmsData, success: true });
        }
    } catch (error) {
        console.error('Error in getCmsController:', error);
        return res.status(500).json({ message: error.message, success: false });
    }
}

// Helper to delete a file from disk
const deleteFile = (filepath) => {
    if (!filepath) return;
    const filePath = path.resolve(filepath);
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }
};

// ADD BLOG
export const addBlog = async (req, res) => {
    try {

        const {
            hindiHeading,
            heading,
            hindiSubHeading,
            subHeading,
            hindiContent,
            content,
            category
        } = req.body;

        const image = req.file ? req.file.path : "";

        const blog = await Blog.create({
            image,
            hindiHeading,
            heading,
            hindiSubHeading,
            subHeading,
            hindiContent,
            content,
            category
        });

        res.status(201).json({
            success: true,
            message: "Blog added successfully",
            blog
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// GET ALL BLOGS
export const getBlogs = async (req, res) => {
    try {
        const category = req.query.category;
        const customId = req.query.customId;
        const skip = parseInt(req.query.skip) || 0;
        const limit = parseInt(req.query.limit) || 10;
        const searchText = req.query.search || "";

        let match = {};
        if (category) {
            match.category = new RegExp(category, "i");
        }
        if (customId) {
            match.customId = customId;
        }
        if (searchText) {
            match.$or = [
                { heading: { $regex: searchText, $options: "i" } },
                { subHeading: { $regex: searchText, $options: "i" } },
                { content: { $regex: searchText, $options: "i" } },
                { hindiHeading: { $regex: searchText, $options: "i" } },
                { hindiSubHeading: { $regex: searchText, $options: "i" } },
                { hindiContent: { $regex: searchText, $options: "i" } }
            ];
        }
        const blogs = await Blog.find(match).sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
        const topPost = await Blog.findOne().sort({ totalViews: -1 }).limit(1);
        const latestPost = await Blog.find().sort({ createdAt: -1 }).limit(2);
        const total = await Blog.countDocuments(match)
        res.status(200).json({
            success: true,
            blogs, totalPage: Math.ceil(total / limit), topPost, latestPost
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// GET SINGLE BLOG
export const getBlogData = async (req, res) => {
    try {

        const blog = await Blog.findById(req.params.id);

        blog.totalViews = blog.totalViews + 1;
        await blog.save();
        if (!blog) {
            return res.status(404).json({
                success: false,
                message: "Blog not found"
            });
        }

        res.status(200).json({
            success: true,
            blog
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// UPDATE BLOG
export const updateBlog = async (req, res) => {
    try {

        const blog = await Blog.findById(req.params.id);

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: "Blog not found"
            });
        }

        // delete old image if new image uploaded
        if (req.file) {

            if (fs.existsSync(blog.image)) {
                fs.unlinkSync(blog.image);
            }

            blog.image = req.file.path;
        }

        blog.hindiHeading = req.body.hindiHeading || blog.hindiHeading;
        blog.heading = req.body.heading || blog.heading;
        blog.hindiSubHeading = req.body.hindiSubHeading || blog.hindiSubHeading;
        blog.subHeading = req.body.subHeading || blog.subHeading;
        blog.hindiContent = req.body.hindiContent || blog.hindiContent;
        blog.content = req.body.content || blog.content;
        blog.category = req.body.category || blog.category;

        await blog.save();

        res.status(200).json({
            success: true,
            message: "Blog updated successfully",
            blog
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getBlogCategory = async (req, res) => {
    try {
        const category = await Blog.find().select("category").distinct("category");
        res.status(200).json({
            success: true,
            category
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
}


// DELETE BLOG
export const deleteBlog = async (req, res) => {
    try {

        const blog = await Blog.findById(req.params.id);

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: "Blog not found"
            });
        }

        // delete image
        if (fs.existsSync(blog.image)) {
            fs.unlinkSync(blog.image);
        }

        await blog.deleteOne();

        res.status(200).json({
            success: true,
            message: "Blog deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export { generalDataController, getGeneralDataController, aboutDataController, getAboutUsDataController }
export { addReviewController, getAllReviewsController, updateReviewContoller, deleteReviewContoller }
export { addFeatureController, getAllFeaturesController, getFeatureByIdContoroller, updateFeatureContoller, deleteFeatureContoller }
export { homeDataController, getHomeDataController, getPartnerDataController, partnerDataController }
export { addFrontendSupportController, getFrontendSupportController, cmsController, getCmsController }
export { addHowItWorkController, getHowItWorkController, updateHowItWorkController, deleteHowItWorkController }
export { addAboutFeatureController, getAboutFeaturesController, updateAboutFeatureContoller, deleteAboutFeatureContoller }
export { addPartnerCategoryController, getPartnerCategorysController, updatePartnerCategoryContoller, deletePartnerCategoryContoller }