'use client';
import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { initDesigner } from '../lib/designer';

const Jacket3D = dynamic(() => import('./Jacket3D'), { ssr: false }); // three.js stays out of every other page

// Imperative designer (lib/designer.js) mounted on the markup below.
export default function VarsityDesigner() {
  const ref = useRef(null);
  useEffect(() => initDesigner(ref.current), []);

  return (
    <section id="vd" ref={ref} aria-label="Varsity jacket designer">
      <div id="scene">
        <div id="grade"><div id="bg"></div><div id="tint"></div></div>
        <div id="vignette"></div>
      </div>

      <div id="stage">
        <div id="modelWrap" className="full">
          <div id="shadow"></div>
          <div id="modelInner"><div id="breath"><div id="figs"></div><div id="scan"></div><div id="hotspots"></div></div></div>
          <Jacket3D />
        </div>

        <div id="tabs" className="glass"><span id="tabInd" className="pill-on"></span></div>
        <div id="icons"></div>
        <div id="more" className="glass">
          <button data-m="share">Share design link</button>
          <button data-m="export">Download image</button>
          <button data-m="dup">Duplicate to library</button>
          <button data-m="guide">Size guide</button>
        </div>
        <div id="cartP" className="glass">
          <h3>Cart<small id="cartNote">0 jackets</small></h3>
          <div className="cl" id="cartList"></div>
          <div className="tot"><span>Total</span><b id="cartTot">$0</b></div>
          <button className="ob" id="checkout">Request order</button>
          <p className="note">We reply with a proof and confirm before anything is cut.</p>
        </div>

        <div id="profile" className="glass">
          <div id="ava"></div>
          <div>
            <div className="pname">
              <span id="pName">Jacket #1</span>
              <button id="pEdit" className="rb38" aria-label="Rename jacket"></button>
              <button id="pShuf" className="glass rb38" aria-label="Shuffle team colours"></button>
            </div>
            <div className="meta">
              <span id="pMat"></span><span className="dv"></span>
              <span id="pSize"></span><span className="dv"></span>
              <span className="wx"><span id="pTag"></span><span id="pPrice"></span><span className="wtip" id="pTip"></span></span>
            </div>
          </div>
        </div>

        <div id="side" className="glass"><span id="sideInd" className="pill-on"></span></div>
        <button id="rand" className="glass"><span id="randIc"></span>Randomize jacket</button>

        <div id="panel" className="glass">
          <div className="view" id="v-mat"></div>
          <div className="view" id="v-style"></div>
          <div className="view" id="v-colors"></div>
          <div className="view" id="v-designs"></div>
          <div className="view" id="v-size"></div>
        </div>

        <div id="lib" className="glass">
          <h3>Library<small id="libNote">0 saved</small></h3>
          <div className="lr" id="libRow"></div>
        </div>

        <div id="ctrl" className="glass">
          <button className="cb" id="undo"></button>
          <button className="cb" id="redo"></button>
          <button className="cb" id="view"></button>
          <button className="cb" id="zoom"></button>
          <button className="cb" id="reset"></button>
        </div>

        <div id="real" className="glass">
          <div className="rtop"><span className="t">Material detail</span></div>
          <div className="rmid"><input type="range" id="realIn" min="0" max="100" defaultValue="80" /><b id="realVal">80%</b></div>
          <div className="rends"><span>Flat</span><span>Photo real</span></div>
        </div>

        <div id="filt" className="glass">
          <div className="ddw" id="ddw">
            <div className="t">Filter</div>
            <button id="ddBtn"><span id="ddLabel">Daylight</span></button>
            <div id="ddList" className="glass"></div>
          </div>
          <div className="thumbs" id="thumbs"></div>
          <button className="nx" id="nx" aria-label="More filters">›</button>
        </div>

        <div id="save" className="glass"><button id="saveBtn">SAVE DESIGN</button></div>

        <div id="toast" className="glass"><span id="toastIc"></span><span id="toastMsg"></span></div>
      </div>
      <input type="file" id="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden />

    </section>
  );
}
