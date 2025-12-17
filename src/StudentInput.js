import React, { useState } from "react";
import "./App.css";

const StudentInput = ({ onSubmit }) => {
  const [name, setName] = useState("");

  return (
    <div className="card center-card">
      <h1>Enter Your Name</h1>
      <input
        type="text"
        placeholder="Your Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <button
        onClick={() => {
          if (name.trim() !== "") onSubmit(name.trim());
          else alert("Please enter your name");
        }}
      >
        Submit
      </button>
    </div>
  );
};

export default StudentInput;

