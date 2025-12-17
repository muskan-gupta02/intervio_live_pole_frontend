import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import StudentInput from "./StudentInput";
import "./App.css";

const socket = io("https://intervio-live-pole.onrender.com"); // Backend URL

function App() {
  const [role, setRole] = useState("");
  const [pendingRole, setPendingRole] = useState("");
  const [studentName, setStudentName] = useState("");
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", "", "", ""]);
  const [currentPoll, setCurrentPoll] = useState(null);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [pollEndTime, setPollEndTime] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    socket.on("new_poll", (poll) => {
      console.log("New poll received:", poll); // Debug log
      
      setCurrentPoll({ ...poll });
      setShowHistory(false);
      setHasVoted(false);
      setErrorMessage("");
      
      // Set poll end time
      const endTime = poll.pollEndTime;
      console.log("Poll end time:", endTime, "Current time:", Date.now()); // Debug
      
      setPollEndTime(endTime);
      
      // Calculate initial countdown
      if (endTime) {
        const remainingMs = endTime - Date.now();
        const secs = Math.max(0, Math.ceil(remainingMs / 1000));
        console.log("Initial countdown:", secs); // Debug
        setCountdown(secs);
      } else {
        console.log("No endTime, setting default 60");
        setCountdown(60);
      }
    });
  
    socket.on("poll_results", (poll) => {
      console.log("Poll results received:", poll); // Debug log
      
      const snapshot = { ...poll, savedAt: Date.now() };
      setCurrentPoll(snapshot);
      
      if (poll.timeRemaining === 0) {
        setHistory((prev) => {
          const exists = prev.some(p => 
            p.question === poll.question && 
            Math.abs((p.savedAt || 0) - snapshot.savedAt) < 1000
          );
          if (!exists) {
            return [snapshot, ...prev];
          }
          return prev;
        });
      }
      
      const endTime = poll.pollEndTime;
      setPollEndTime(endTime);
      
      if (endTime) {
        const remainingMs = endTime - Date.now();
        setCountdown(Math.max(0, Math.ceil(remainingMs / 1000)));
      } else {
        setCountdown(poll.timeRemaining ?? 0);
      }
    });
  
    socket.on("error", (data) => {
      setErrorMessage(data.message);
      setTimeout(() => setErrorMessage(""), 3000);
    });
  
    return () => {
      socket.off("new_poll");
      socket.off("poll_results");
      socket.off("error");
    };
  }, []);

  // Timer countdown effect
  // Timer countdown effect
useEffect(() => {
  if (!pollEndTime) {
    console.log("No pollEndTime set");
    return undefined;
  }
  
  console.log("Timer started. End time:", new Date(pollEndTime));
  
  const id = setInterval(() => {
    const now = Date.now();
    const remainingMs = pollEndTime - now;
    const secs = Math.ceil(remainingMs / 1000);
    
    console.log("Remaining seconds:", secs); // Debug log
    
    if (remainingMs <= 0) {
      setCountdown(0);
      clearInterval(id);
    } else {
      setCountdown(secs);
    }
  }, 100);
  
  return () => clearInterval(id);
}, [pollEndTime]);

  const selectRole = (r) => {
    setPendingRole(r);
    setRole(r);
  };

  const handleStudentSubmit = (name) => {
    setStudentName(name);
    socket.emit("join_student", name);
  };

  const handleTeacherSubmit = () => {
    // Validation
    if (!pollQuestion.trim()) {
      alert("Please enter a question");
      return;
    }
    
    const validOptions = pollOptions.filter(opt => opt.trim() !== "");
    if (validOptions.length < 2) {
      alert("Please provide at least 2 options");
      return;
    }

    socket.emit("create_poll", { 
      question: pollQuestion, 
      options: validOptions 
    });
    
    setPollQuestion("");
    setPollOptions(["", "", "", ""]);
  };

  const handleAnswer = (index) => {
    // Frontend validation
    if (countdown <= 0) {
      setErrorMessage("Time's up! Poll has ended.");
      return;
    }
    
    if (hasVoted) {
      setErrorMessage("You have already voted!");
      return;
    }

    socket.emit("submit_answer", index);
    setHasVoted(true); // Disable further voting
  };

  const totalVotes =
    currentPoll && Array.isArray(currentPoll.answers)
      ? currentPoll.answers.reduce((sum, n) => sum + (Number(n) || 0), 0)
      : 0;

  const formatTime = (secs) => {
    const s = Math.max(0, Math.floor(secs));
    const m = Math.floor(s / 60)
      .toString()
      .padStart(2, "0");
    const r = (s % 60).toString().padStart(2, "0");
    return `${m}:${r}`;
  };

  return (
    <div className="app">
      <div className="badge">Intervue Poll</div>

      {/* Error Message Toast */}
      {errorMessage && (
        <div className="error-toast" style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          background: '#ff4444',
          color: 'white',
          padding: '12px 20px',
          borderRadius: '8px',
          zIndex: 9999,
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        }}>
          {errorMessage}
        </div>
      )}

      {!role && (
        <div className="panel intro">
          <h1>
            Welcome to the <span>Live Polling System</span>
          </h1>
          <p className="sub">
            Please select the role that best describes you to begin using the live polling
            system
          </p>
          <div className="role-choose">
            <button
              className={`role-tile ${pendingRole === "Student" ? "active" : ""}`}
              onClick={() => selectRole("Student")}
            >
              <div className="tile-title">I'm a Student</div>
              <div className="tile-copy">
                Lorem Ipsum is simply dummy text of the printing and typesetting industry
              </div>
            </button>
            <button
              className={`role-tile ${pendingRole === "Teacher" ? "active" : ""}`}
              onClick={() => selectRole("Teacher")}
            >
              <div className="tile-title">I'm a Teacher</div>
              <div className="tile-copy">
                Submit answers and view live poll results in real-time.
              </div>
            </button>
          </div>
          <button
            className="primary action"
            disabled={!pendingRole}
            onClick={() => pendingRole && setRole(pendingRole)}
          >
            Continue
          </button>
        </div>
      )}

      {role === "Student" && !studentName && (
        <div className="panel intro">
          <h2>
            Let's <span>Get Started</span>
          </h2>
          <p className="sub">
            If you're a student, you'll be able to submit your answers, participate in live
            polls, and see how your responses compare with your classmates
          </p>
          <div className="form-block">
            <label>Enter your Name</label>
            <StudentInput onSubmit={handleStudentSubmit} />
          </div>
        </div>
      )}

      {role === "Teacher" && (
        <div className="panel teacher">
          <div className="panel-head">
            <div>
              <p className="eyebrow">Intervue Poll</p>
              <h2>
                Let's <span>Get Started</span>
              </h2>
              <p className="sub">
                You'll have the ability to create and manage polls, ask questions, and monitor
                your students' responses in real-time.
              </p>
            </div>
            <button className="ghost" onClick={() => setRole("")}>
              Switch role
            </button>
          </div>

          <div className="field-block">
            <label>Enter your question</label>
            <textarea
              placeholder="Type your question"
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              maxLength={100}
            />
            <div className="counter">{pollQuestion.length}/100</div>
          </div>

          <div className="option-head">
            <span>Edit Options</span>
            <span>Is it Correct?</span>
          </div>

          <div className="option-list">
            {pollOptions.map((opt, i) => (
              <div className="option-row" key={i}>
                <div className="option-index">{i + 1}</div>
                <input
                  type="text"
                  placeholder="Enter option"
                  value={pollOptions[i]}
                  onChange={(e) => {
                    const next = [...pollOptions];
                    next[i] = e.target.value;
                    setPollOptions(next);
                  }}
                />
                <div className="radio-group">
                  <label>
                    <input type="radio" name={`opt-${i}`} disabled />
                    <span>Yes</span>
                  </label>
                  <label>
                    <input type="radio" name={`opt-${i}`} disabled />
                    <span>No</span>
                  </label>
                </div>
              </div>
            ))}
          </div>

          <button className="link-btn" type="button" disabled>
            + Add More option
          </button>

          <div className="footer-bar">
            <button className="primary" onClick={handleTeacherSubmit}>
              Ask Question
            </button>
          </div>

          {currentPoll && (
            <div className="result-card">
              <div className="result-head">
                <p className="eyebrow">Question</p>
                <h3>{currentPoll.question}</h3>
                {countdown > 0 && (
                  <p className="eyebrow" style={{color: countdown < 10 ? '#ff4444' : '#666'}}>
                    Time left: {formatTime(countdown)}
                  </p>
                )}
                {countdown === 0 && (
                  <p className="eyebrow" style={{color: '#ff4444'}}>
                    Poll Ended
                  </p>
                )}
              </div>
              <div className="bar-list">
                {currentPoll.options.map((opt, i) => {
                  const count = Number(currentPoll.answers[i]) || 0;
                  const pct = totalVotes ? Math.round((count / totalVotes) * 100) : 0;
                  return (
                    <div className="bar-row" key={i}>
                      <div className="bar-label">
                        <span className="bubble">{i + 1}</span>
                        <span>{opt}</span>
                      </div>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${pct}%` }} />
                        <span className="bar-value">{pct}% ({count} votes)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="history">
                <button
                  className="ghost small"
                  type="button"
                  onClick={() => setShowHistory(true)}
                  disabled={!history.length}
                >
                  View Poll history
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {role === "Student" && studentName && currentPoll && (
        <div className="panel student">
          <div className="panel-head">
            <p className="eyebrow">Question</p>
            <h3>{currentPoll.question}</h3>
            <p className="eyebrow" style={{
              color: countdown < 10 ? '#ff4444' : '#666',
              fontSize: '18px',
              fontWeight: 'bold'
            }}>
              Time left: {formatTime(countdown)}
            </p>
          </div>

          {countdown > 0 ? (
            <div className="vote-list">
              {currentPoll.options.map((opt, i) => (
                <button
                  className={`vote-row ${hasVoted ? 'disabled' : ''}`}
                  key={i}
                  onClick={() => handleAnswer(i)}
                  disabled={hasVoted || countdown <= 0}
                  style={{
                    opacity: hasVoted || countdown <= 0 ? 0.6 : 1,
                    cursor: hasVoted || countdown <= 0 ? 'not-allowed' : 'pointer'
                  }}
                >
                  <span className="bubble">{i + 1}</span>
                  <span className="vote-text">{opt}</span>
                </button>
              ))}
              {hasVoted && (
                <p style={{
                  textAlign: 'center',
                  color: '#4CAF50',
                  marginTop: '16px',
                  fontWeight: '600'
                }}>
                  ✓ Your vote has been recorded!
                </p>
              )}
            </div>
          ) : (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              background: '#fff3cd',
              borderRadius: '12px',
              margin: '20px 0'
            }}>
              <h3 style={{color: '#856404', marginBottom: '8px'}}>⏰ Time's Up!</h3>
              <p style={{color: '#856404'}}>The poll has ended. View results below.</p>
            </div>
          )}

          <div className="result-card">
            <div className="result-head">
              <p className="eyebrow">Live results</p>
              <h3>How the class voted</h3>
            </div>
            <div className="bar-list">
              {currentPoll.answers.map((a, i) => {
                const count = Number(a) || 0;
                const pct = totalVotes ? Math.round((count / totalVotes) * 100) : 0;
                return (
                  <div className="bar-row" key={i}>
                    <div className="bar-label">
                      <span className="bubble">{i + 1}</span>
                      <span>{currentPoll.options[i]}</span>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${pct}%` }} />
                      <span className="bar-value">{pct}% ({count} votes)</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="history">
              <button
                className="ghost small"
                type="button"
                onClick={() => setShowHistory(true)}
                disabled={!history.length}
              >
                View Poll history
              </button>
            </div>
          </div>
        </div>
      )}

      {role === "Student" && studentName && !currentPoll && (
        <div className="panel waiting">
          <div className="badge">Intervue Poll</div>
          <div className="loader" />
          <h2>Wait for the teacher to ask questions..</h2>
        </div>
      )}

      {showHistory && (
        <div className="history-panel">
          <div className="history-card">
            <div className="history-head">
              <div>
                <p className="eyebrow">View</p>
                <h3>Poll History</h3>
              </div>
              <button className="ghost" onClick={() => setShowHistory(false)}>
                Close
              </button>
            </div>
            <div className="history-list">
              {history.length === 0 && <p className="muted">No history yet.</p>}
              {history.map((item, idx) => {
                const total =
                  item.answers?.reduce((sum, n) => sum + (Number(n) || 0), 0) || 0;
                return (
                  <div className="history-item" key={item.savedAt ?? idx}>
                    <p className="eyebrow">Question {history.length - idx}</p>
                    <h4>{item.question}</h4>
                    <div className="bar-list">
                      {item.options.map((opt, i) => {
                        const count = Number(item.answers[i]) || 0;
                        const pct = total ? Math.round((count / total) * 100) : 0;
                        return (
                          <div className="bar-row" key={i}>
                            <div className="bar-label">
                              <span className="bubble">{i + 1}</span>
                              <span>{opt}</span>
                            </div>
                            <div className="bar-track">
                              <div className="bar-fill" style={{ width: `${pct}%` }} />
                              <span className="bar-value">{pct}% ({count} votes)</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;