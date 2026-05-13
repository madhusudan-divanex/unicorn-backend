import mongoose, { Schema } from "mongoose";
const auditLogSchema = new Schema({     
    title:{
        type: String,
        required: true
    }, 
    description: {
        type: String,
        required: true
    },
    action:{
        type:String
    }
}, { timestamps: true });

const AuditLog = mongoose.model('audit-log', auditLogSchema);
export default AuditLog;
