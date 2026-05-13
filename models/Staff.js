import mongoose, { Schema } from "mongoose";

const permissionSchema=new Schema({
    name:{type:String,required:true},
    email:{type:String,required:true},
    password:{type:String,required:true},

    createUser:{type:Boolean,default:false},
    editUser:{type:Boolean,default:false},
    deleteUser:{type:Boolean,default:false},

    kycStatus:{type:Boolean,default:false},
    withdrawStatus:{type:Boolean,default:false},


    frontendData:{type:Boolean,default:false},

    addPlan:{type:Boolean,default:false},
    deletePlan:{type:Boolean,default:false},  
    editPlan:{type:Boolean,default:false},  

    addPromo:{type:Boolean,default:false},
    deletePromo:{type:Boolean,default:false},  
    editPromo:{type:Boolean,default:false},

    addNotification:{type:Boolean,default:false},
    deleteNotification:{type:Boolean,default:false},  
    editNotification:{type:Boolean,default:false},

},{timestamps:true})

const Staff=mongoose.model('staff',permissionSchema)

export default Staff