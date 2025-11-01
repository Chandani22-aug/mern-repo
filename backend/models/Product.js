const mongoose=require("mongoose")
const {Schema}=mongoose

const productSchema= new Schema({
    title:{
        type:String,
        required:true
    },
    description:{
        type:String,
        required:true
    },
    price:{
        type:Number,
        required:true
    },
    discountPercentage: {
        type: Number,
        default: 0,
    },
    category:{
        type:Schema.Types.ObjectId,
        ref:"Category",
        required:true
    },
    brand:{
        type:Schema.Types.ObjectId,
        ref:"Brand",
        required:true
    },
    stockQuantity:{
        type:Number,
        required:true
    },
    thumbnail:{
        type:String,
        required:true
    },
    images:{
        type:[String],
        required:true
    },
    isDeleted:{
        type:Boolean,
        default:false
    }
},{timestamps:true,versionKey:false, toJSON: { virtuals: true }, toObject: { virtuals: true }})

productSchema.virtual("thumbnailUrl").get(function () {
  if (!this.thumbnail) return this.thumbnail;
  if (this.thumbnail.startsWith("http")) {
    // Proxy remote images through backend to avoid external loading issues
    const base = (process.env.BASE_URL || '').replace(/\/$/, '');
    return `${base}/image-proxy?url=${encodeURIComponent(this.thumbnail)}`;
  }
  return `${process.env.BASE_URL}/uploads/${this.thumbnail}`;
});

productSchema.virtual("imagesUrl").get(function () {
  if (!Array.isArray(this.images) || this.images.length === 0) return this.images;
  const base = (process.env.BASE_URL || '').replace(/\/$/, '');
  return this.images.map((image) => {
    if (!image) return image;
    if (image.startsWith("http")) {
      return `${base}/image-proxy?url=${encodeURIComponent(image)}`;
    }
    return `${process.env.BASE_URL}/uploads/${image}`;
  });
});

const virtual = productSchema.virtual("id");
virtual.get(function () {
  return this._id;
});

module.exports=mongoose.model('Product',productSchema)