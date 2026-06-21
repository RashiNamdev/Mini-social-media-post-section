const mongoose = require('mongoose');


const postSchema = mongoose.Schema({

    user:{
        type: mongoose.Schema.Types.ObjectId,
        ref:'User'
    },

    date:{
        type:Date,
        default:Date.now
    },

    content:String,

    likes:[
        {
            type: mongoose.Schema.Types.ObjectId,
            ref:'User'
        }
    ],
    posts:[
 {
   type: mongoose.Schema.Types.ObjectId,
   ref:'Post'
 }
]

});


module.exports = mongoose.model('Post', postSchema);