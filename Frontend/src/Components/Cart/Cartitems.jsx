import axios from "axios"
import { useState } from "react"
import API_URL from "../../config"

const Cartitems = ({ item, fetchData }) => {

    const [showOrder, setShowOrder] = useState(false)
    const [payment, setPayment] = useState("")
    const DeleteItem = async () => {

        await axios.delete(`${API_URL}/DeleteCart/${item._id}`)
        fetchData()

    }

    const Increase = async () => {
        await axios.put(`${API_URL}/Increase/${item._id}`)
        fetchData()

    }

    const Decrease = async () => {

        await axios.put(`${API_URL}/Decrease/${item._id}`)

        fetchData()

    }

    const OrderThis = async () => {

        if (!payment) {

            alert("Select Payment Method")

            return

        }

        try {
            if (payment === "Cash On Delivery") {
                await axios.post(`${API_URL}/PlaceOrder`, { paymentMethod: payment, cartItemId: item._id })
                await fetchData()
                alert("Order Placed Successfully ✅")
                return
            }

            const res = await axios.post(`${API_URL}/CreateOrder`, { cartItemId: item._id })


        const options = {

            key: import.meta.env.VITE_RAZORPAY_KEY_ID,

            amount: res.data.amount,

            currency: "INR",

            name: "Pizza Palace",

            description: "Pizza Order",

            order_id: res.data.id,


            handler: async function (response) {

                try {
                    await axios.post(`${API_URL}/PlaceOrder`, {
                        paymentMethod: "UPI",
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_signature: response.razorpay_signature
                    })
                    await fetchData()
                    alert("Payment Successful ✅")
                } catch (error) {
                    alert(error.response?.data?.message || "Payment verification failed. Contact support before retrying.")
                }

            }

        }


            if (!window.Razorpay) throw new Error("Payment service is unavailable")
            new window.Razorpay(options).open()
        } catch (error) {
            alert(error.response?.data?.message || error.message || "Unable to start checkout")
        }

    }

    return (

        <div className="border rounded-xl p-5 shadow-md">

            <div className="flex flex-col lg:flex-row justify-between items-center">

                <div className="flex items-center gap-5">

                    <img
                        src={item.img.replace("/src", "")}
                        alt={item.name}
                        className="w-28 h-28 object-contain"
                    />

                    <div>

                        <h1 className="font-bold text-xl">

                            {item.name}

                        </h1>

                        <p className="text-gray-500">

                            Delicious Pizza

                        </p>

                        <p className="font-semibold text-lg mt-2">

                            Rate: ₹{item.price * item.quantity}

                        </p>

                    </div>

                </div>


                <div className="flex items-center gap-5 mt-5 lg:mt-0">

                    <div className="flex items-center border rounded-lg overflow-hidden">

                        <button
                            onClick={Decrease}
                            className="px-4 py-2 bg-gray-100 hover:bg-gray-300 cursor-pointer"
                        >
                            -
                        </button>

                        <span className="px-5">

                            {item.quantity}

                        </span>

                        <button
                            onClick={Increase}
                            className="px-4 py-2 bg-gray-100 hover:bg-gray-300 cursor-pointer"
                        >
                            +
                        </button>

                    </div>


                    <button
                        onClick={DeleteItem}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                    >

                        <i className="fa-solid fa-trash"></i>

                    </button>

                </div>

            </div>


            {/* Order Section */}

            <div className="mt-5">

                <button
                    onClick={() => setShowOrder(!showOrder)}
                    className="bg-black text-white px-6 py-2 rounded-xl hover:bg-gray-800 cursor-pointer"
                >

                    Order Now

                </button>

            </div>


            {
                showOrder && (

                    <div className="mt-5 border rounded-xl p-5 bg-gray-50 flex flex-col gap-5">

                        <h1 className="font-bold text-lg">

                            Select Payment Method

                        </h1>


                        <div className="flex flex-col gap-3">

                            <label className="flex items-center gap-2">

                                <input
                                    type="radio"
                                    name="payment"
                                    value="Cash On Delivery"
                                    onChange={(e) => setPayment(e.target.value)}
                                />

                                Cash On Delivery

                            </label>


                            <label className="flex items-center gap-2">

                                <input
                                    type="radio"
                                    name="payment"
                                    value="UPI"
                                    onChange={(e) => setPayment(e.target.value)}
                                />

                                UPI

                            </label>

                        </div>


                        <button
                            onClick={OrderThis}
                            className="bg-green-600 text-white py-3 rounded-xl hover:bg-green-700"
                        >

                            Confirm Order

                        </button>

                    </div>

                )
            }

        </div>

    )

}

export default Cartitems
