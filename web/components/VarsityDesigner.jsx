'use client';
import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { initDesigner } from '../lib/designer';
import { use3D } from '../lib/jacket3d/store';

const Jacket3D = dynamic(() => import('./Jacket3D').catch(() => { use3D.setState({ failed: true }); return () => null; }), { ssr: false }); // three.js stays out of every other page

// Imperative designer (lib/designer.js) mounted on the markup below.
export default function VarsityDesigner() {
  const ref = useRef(null);
  useEffect(() => initDesigner(ref.current), []);

  return (
    <section id="vd" ref={ref} aria-label="Varsity jacket designer">
      <div id="scene"><div id="grade"></div><div id="tint"></div></div>

      <div id="stage">
        <div id="modelWrap" className="full">
          <div id="modelInner"><div id="figs"></div><div id="scan"></div><div id="hotspots"></div></div>
          <div id="wait" aria-hidden="true"></div>
          <Jacket3D />
        </div>

        <header id="profile">
          <div id="ava"></div>
          <div className="who">
            <div className="pname">
              <span id="pName">Jacket #1</span>
              <button id="pEdit" className="rb38" aria-label="Rename jacket"></button>
            </div>
            <div className="meta"><span id="pMat"></span><span className="dv"></span><span id="pSize"></span></div>
          </div>
        </header>
        <div id="icons"></div>

        <nav id="tabs" className="glass" aria-label="Design sections"></nav>
        <div id="side" className="glass" role="group" aria-label="Jacket parts"></div>

        <div id="ctrl" className="glass" role="group" aria-label="History and view">
          <button className="cb" id="undo"></button>
          <button className="cb" id="redo"></button>
          <button className="cb" id="view"></button>
          <button className="cb" id="zoom"></button>
          <button className="cb" id="reset"></button>
        </div>

        <div id="panel" className="glass">
          <button id="grab" type="button" aria-label="Resize the options panel"></button>
          <div className="views">
            <div className="view" id="v-mat"></div>
            <div className="view" id="v-style"></div>
            <div className="view" id="v-colors"></div>
            <div className="view" id="v-designs"></div>
            <div className="view" id="v-size"></div>
          </div>
          <div id="acc" className="acc" hidden></div>
          <footer id="foot">
            <button id="sum" type="button" aria-expanded="false" aria-controls="acc"><small>Total</small><b id="pPrice"></b><span id="sumIc"></span></button>
            <button id="saveBtn" type="button" className="ob ghost">Save</button>
            <button id="addCart" type="button" className="ob">Add to cart</button>
          </footer>
        </div>

        <div id="more" className="glass pop">
          <button data-m="share">Share design link</button>
          <button data-m="export">Download image</button>
          <button data-m="dup">Duplicate to library</button>
          <button data-m="rand">Surprise me</button>
          <button data-m="guide">Size guide</button>
          <div className="look">
            <label htmlFor="realIn"><span>Fabric detail</span><b id="realVal">80%</b></label>
            <input type="range" id="realIn" min="0" max="100" defaultValue="80" />
            <span>Backdrop light</span>
            <div id="filt" role="group" aria-label="Backdrop light"></div>
          </div>
        </div>
        <div id="cartP" className="glass pop">
          <h3>Cart<small id="cartNote">0 jackets</small></h3>
          <div className="cl" id="cartList"></div>
          <div className="tot"><span>Total</span><b id="cartTot">$0</b></div>
          <button className="ob" id="checkout">Request order</button>
          <p className="note">We reply with a proof and confirm before anything is cut.</p>
        </div>
        <div id="lib" className="glass pop" role="dialog" aria-label="Design library">
          <div className="lh">
            <div className="ltabs" id="libTabs"></div>
            <button id="libX" type="button" className="rb38" aria-label="Close the library">×</button>
          </div>
          <div className="lr" id="libRow"></div>
        </div>

        <div id="toast" className="pop" role="status"><span id="toastIc"></span><span id="toastMsg"></span></div>
      </div>
      <input type="file" id="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden />
    </section>
  );
}
