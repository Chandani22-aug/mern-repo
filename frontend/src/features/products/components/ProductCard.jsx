import { FormHelperText, Paper, Stack, Typography, useMediaQuery, useTheme} from '@mui/material'
import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import Favorite from '@mui/icons-material/Favorite';
import Checkbox from '@mui/material/Checkbox';
import { useDispatch, useSelector } from 'react-redux';
import { selectWishlistItems } from '../../wishlist/WishlistSlice';
import { selectLoggedInUser } from '../../auth/AuthSlice';
import { addToCartAsync,selectCartItems } from '../../cart/CartSlice';
import {motion} from 'framer-motion'

export const ProductCard = ({id,title,price,thumbnail,thumbnailUrl,brand,stockQuantity,handleAddRemoveFromWishlist,isWishlistCard,isAdminCard}) => {


    const navigate=useNavigate()
    const wishlistItems=useSelector(selectWishlistItems)
    const loggedInUser=useSelector(selectLoggedInUser)
    const cartItems=useSelector(selectCartItems)
    const dispatch=useDispatch()
    let isProductAlreadyinWishlist=-1


    const theme=useTheme()
    const is1410=useMediaQuery(theme.breakpoints.down(1410))
    const is932=useMediaQuery(theme.breakpoints.down(932))
    const is752=useMediaQuery(theme.breakpoints.down(752))
    const is500=useMediaQuery(theme.breakpoints.down(500))
    const is608=useMediaQuery(theme.breakpoints.down(608))
    const is488=useMediaQuery(theme.breakpoints.down(488))
    const is408=useMediaQuery(theme.breakpoints.down(408))

    // Be defensive: some seed/test data may contain wishlist items with a missing product (null after deletions)
    isProductAlreadyinWishlist = wishlistItems?.some((item)=>item?.product?._id===id) || false

    const isProductAlreadyInCart = cartItems?.some((item)=>item?.product?._id===id) || false

    const handleAddToCart=async(e)=>{
        e.stopPropagation()
        const data={user:loggedInUser?._id,product:id}
        dispatch(addToCartAsync(data))
    }

    // Compute robust image src with fallbacks. Prefer same-origin routes proxied by frontend nginx.
    const initialImgSrc = useMemo(() => {
        const direct = thumbnailUrl && typeof thumbnailUrl === 'string' ? thumbnailUrl : null
        if (direct) {
            // Cases:
            // 1) Absolute remote URL -> use as-is
            if (/^https?:\/\//i.test(direct)) return direct
            // 2) Already correct absolute path
            if (direct.startsWith('/uploads/')) return direct
            // 3) Provided as 'uploads/filename.jpg'
            if (direct.startsWith('uploads/')) return `/${direct}`
            // 4) Provided mistakenly like 'undefined/uploads/filename.jpg' -> strip leading junk before 'uploads/'
            const idx = direct.indexOf('uploads/')
            if (idx > -1) return `/${direct.slice(idx)}`
            // 5) Bare filename -> prefix uploads and encode only the file segment
            return `/uploads/${encodeURIComponent(direct)}`
        }
        if (thumbnail && typeof thumbnail === 'string') {
            if (/^https?:\/\//i.test(thumbnail)) return thumbnail
            return `/uploads/${encodeURIComponent(thumbnail)}`
        }
        return ''
    }, [thumbnailUrl, thumbnail])
    const [imgSrc, setImgSrc] = useState(initialImgSrc)

    const handleImgError = (e) => {
        // Try proxy fallback once if original was remote
        if (thumbnail && /^https?:\/\//i.test(thumbnail)) {
            const proxied = `/image-proxy?url=${encodeURIComponent(thumbnail)}`
            if (imgSrc !== proxied) {
                setImgSrc(proxied)
                return
            }
        }
        // Final fallback: transparent pixel
        const transparent = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
        if (imgSrc !== transparent) setImgSrc(transparent)
    }


  return (
    <>

    {

    isProductAlreadyinWishlist!==-1 ?
    <Stack component={isAdminCard?"":isWishlistCard?"":is408?'':Paper} mt={is408?2:0} elevation={1} p={2} width={is408?'auto':is488?"200px":is608?"240px":is752?"300px":is932?'240px':is1410?'300px':'340px'} sx={{cursor:"pointer"}} onClick={()=>navigate(`/product-details/${id}`)}>

        {/* image display */}
        <Stack>
            <img width={'100%'} style={{aspectRatio:1/1,objectFit:"contain"}} height={'100%'}  src={imgSrc} onError={handleImgError} alt={`${title} photo unavailable`} />
        </Stack>

        {/* lower section */}
        <Stack flex={2} justifyContent={'flex-end'} spacing={1} rowGap={2}>

            <Stack>
                <Stack flexDirection={'row'} alignItems={'center'} justifyContent={'space-between'}>
                    <Typography variant='h6' fontWeight={400}>{title}</Typography>
                    {
                    !isAdminCard && 
                    <motion.div whileHover={{scale:1.3,y:-10,zIndex:100}} whileTap={{scale:1}} transition={{duration:.4,type:"spring"}}>
                        <Checkbox onClick={(e)=>e.stopPropagation()} checked={isProductAlreadyinWishlist} onChange={(e)=>handleAddRemoveFromWishlist(e,id)} icon={<FavoriteBorder />} checkedIcon={<Favorite sx={{color:'red'}} />} />
                    </motion.div>
                    }
                </Stack>
                <Typography color={"text.secondary"}>{brand}</Typography>
            </Stack>

            <Stack sx={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
                <Typography>${price}</Typography>
                {
                    !isWishlistCard? isProductAlreadyInCart?
                    'Added to cart'
                    :
                    !isAdminCard &&
                    <motion.button  whileHover={{scale:1.030}} whileTap={{scale:1}} onClick={(e)=>handleAddToCart(e)} style={{padding:"10px 15px",borderRadius:"3px",outline:"none",border:"none",cursor:"pointer",backgroundColor:"black",color:"white",fontSize:is408?'.9rem':is488?'.7rem':is500?'.8rem':'.9rem'}}>
                        <div style={{display:"flex",alignItems:"center",columnGap:".5rem"}}>
                            <p>Add To Cart</p>
                        </div>
                    </motion.button>
                    :''
                }
                
            </Stack>
            {
                stockQuantity<=20 && (
                    <FormHelperText sx={{fontSize:".9rem"}} error>{stockQuantity===1?"Only 1 stock is left":"Only few are left"}</FormHelperText>
                )
            }
        </Stack>
    </Stack> 
    :''
    
    
    }
    
    </>
  )
}
