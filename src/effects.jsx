import {createRoot} from 'react-dom/client'
import Aurora from './Aurora'
import ParticleRays from './ParticleRays'
import LineWaves from './LineWaves'
import SlicedWaves from './SlicedWaves'
import RippleGrid from './RippleGrid'
const get=id=>document.getElementById(id)
const effect=get('effect'),palette=get('palette'),root=createRoot(get('fx'))
const themes=[
 ['#00cfa7','#16bfff','#456aff'],['#765aff','#d381ff','#68b5ff'],
 ['#ff5289','#ff7557','#ffc34e'],['#16c6d9','#70caff','#4574ff'],
 ['#e158ff','#ff629e','#9763ff'],['#8ddc5c','#13c486','#19bbbd'],
 ['#ff4936','#ff9d2d','#ff5679'],['#8099bf','#b6bfee','#78babb']
]
const components=[Aurora,ParticleRays,SlicedWaves,LineWaves,RippleGrid]
const motion=matchMedia('(prefers-reduced-motion:reduce)')
if(motion.matches)effect.value='Off'
motion.onchange=()=>{if(motion.matches){effect.value='Off';render()}}
function render(){
 const lightMode=document.documentElement.dataset.theme==='light'
 const colors=themes[palette.selectedIndex]
 const [color1,color2,color3]=colors
 palette.parentElement.style.setProperty('--swatch','linear-gradient(135deg,'+colors.join(',')+')')
 const Component=components[effect.selectedIndex]
 const props=[{colorStops:colors},{color:color1,particleColor:color2},{color1,color2,color3},{color1,color2,color3},{color:lightMode?color3:color1,cellSize:34}][effect.selectedIndex]
 root.render(!get('room').hidden&&Component?<Component lightMode={lightMode} {...props}/>:null)
}
effect.onchange=palette.onchange=render
const observer=new MutationObserver(render)
observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
observer.observe(get('room'),{attributes:true,attributeFilter:['hidden']})
render()
