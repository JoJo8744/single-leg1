"use client";
import { useState } from "react";

function Converter() {
    const [celsius, setCelsius] = useState("");

    const fahrenheit = Number(celsius) * 9/5 + 32;

    let message;
    if(celsius === "" || isNaN(Number(celsius))) {
        message = "enter a number"
    } else {
        message = fahrenheit.toFixed(1);
    }

    return(

       <main>
            <div>
                <input type="text" value={celsius} onChange={(e) => setCelsius(e.target.value)}
                
                ></input>

                <p>{message}</p>

                <button onClick={() => setCelsius("")}>Reset</button>

            </div>

       </main>
    )
   
}

export default Converter;