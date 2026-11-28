const mongoose=require("mongoose")

const cart=mongoose.model("cart",{
    owner: { type: String, required: true, index: true },
    id:String,
    name: String,
    price: Number,
    img: String,
    quantity: Number
})

module.exports=cart
