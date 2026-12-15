const mongoose=require("mongoose")

const cart=mongoose.model("cart",{
    id:String,
    name: String,
    price: Number,
    img: String,
    quantity: Number
})

module.exports=cart