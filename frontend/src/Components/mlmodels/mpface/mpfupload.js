import 'antd/dist/antd.css'
import React, { useState,useEffect,useRef } from 'react';
import uploadicon from "../uploadicon.png"
import { Button,message } from 'antd';
import * as tf from '@tensorflow/tfjs'
import * as facemesh from '@tensorflow-models/facemesh'
import {drawFace} from '../utilities'
import { useMutation } from "@apollo/client";
import { CREATE_FILE_MUTATION } from "../../../graphql";

const MpfUpload = (props) => {
    const user = props.user;
    const [CreateFile] = useMutation(CREATE_FILE_MUTATION);
    const imgElement = useRef();
    const canvasElement = useRef()
    const [model, setModel] = useState()
    const [modelready, setModelready] = useState(false)
    
    async function loadModel() {
        try {
          const model = await facemesh.load();
          setModel(model);
          setModelready(true)
          message.success("The Model is Ready!",1)
        } catch (err) {
          setModelready(false)
        }
    }

    const uploadresult = async(url) => {
        CreateFile({
            variables:{
                class:"mpface",
                num:1,
                image: [url],
                user: user,
            }
        })
    }

    useEffect(() => {
        tf.ready().then(() => {loadModel()});
    }, []);

    const Predict=async () => {
        message.success({ content: 'Predict!', duration: 1 })
        const targetImg = imgElement.current
        const imgwidth = imgElement.current.width
        const imgheight = imgElement.current.height
        const naturalwidth = targetImg.naturalWidth
        const naturalheight = targetImg.naturalHeight
        const targetCanvas = canvasElement.current
        // webcamRef.current.video.videowidth = videowidth
        // webcamRef.current.video.videoheight = videoheight
        // canvasRef.current.width = videowidth
        // canvasRef.current.height = videoheight
        
        const ctx = canvasElement.current.getContext('2d')
        ctx.clearRect(
            0,
            0,
            canvasElement.current.width+500,
            canvasElement.current.height+500
            );
        ctx.drawImage(targetImg,0,0,naturalwidth,naturalheight,0,0,imgwidth,imgheight)
        const result = await model.estimateFaces(targetCanvas)
        drawFace(result, ctx,640);
        uploadresult(ctx.canvas.toDataURL());
    }

    const [imgsrc, setImgsrc] = useState("")
    const [canpredict, setCanpredict] = useState(false)
    const Loadimage=(e)=>{
        const link = URL.createObjectURL(e.target.files[0])
        // var myImage=new Image();
        // myImage.src=link
        // myImage.onload=function(){
        //     myContext.drawImage(myImage,0,0,myCanvas.width,myCanvas.height);
        // };
        // canvasElement.current.drawImage(link)
        setImgsrc(link)
    }
    useEffect(()=>{
        if(!imgsrc)setCanpredict(true)
        else setCanpredict(false)
    },[imgsrc])

    return (
        <>
        <div /*style={{marginRight: 100}}*/>
        {imgsrc ?
        <>
        
        <img src = {imgsrc} alt="Your upload" id="target_img" ref={imgElement} style={{maxWidth: 400,maxHeight: 300}}/></>:
        <></>}
        <label htmlFor="file-upload" style={{marginTop: 50,marginBottom: 50,maxWidth: 60, display: "inline-block", padding: "6px 12px", cursor: "pointer"}}>
            <img src = {uploadicon} alt="Upload" style={{maxWidth: "100%",}}></img>
        </label>
        <Button type="primary" disabled={canpredict || !modelready} onClick={Predict}>Predict!</Button>
        <input id="file-upload" type="file" onChange={Loadimage} style={{visibility: "hidden"}}/>
        </div>
        <canvas className='output' width= {400} height={300} ref={canvasElement} style={{marginTop: 30}}></canvas></>
    );
};
export default MpfUpload