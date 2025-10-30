const mongoose = require('mongoose');
const userSchema=new mongoose.Schema({
    Username:{type:String,required:true},
    DOB:{type:Date,required:true},
    email:{type:String,required:true,unique:true},
    Course:{type:String,required:true},
    password:{type:String,required:true}
    
});
module.exports=mongoose.model('User',userSchema);
