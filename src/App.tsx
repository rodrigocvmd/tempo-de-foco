import { useState, useEffect, useRef } from "react";
import "./App.css";

const STORAGE_KEY = "focus_tracker_v1";

function App() {
	const [goalHours, setGoalHours] = useState(() => {
		const saved = localStorage.getItem(STORAGE_KEY);
		return saved ? JSON.parse(saved).goalHours : 0;
	});
	const [goalMinutes, setGoalMinutes] = useState(() => {
		const saved = localStorage.getItem(STORAGE_KEY);
		return saved ? JSON.parse(saved).goalMinutes : 0;
	});
	const [timeFocused, setTimeFocused] = useState(() => {
		const saved = localStorage.getItem(STORAGE_KEY);
		if (saved) {
			const data = JSON.parse(saved);
			const goal = data.goalHours * 3600 + data.goalMinutes * 60;
			return Math.max(0, goal - data.timeLeft);
		}
		return 0;
	});
	const [isGoalOpen, setIsGoalOpen] = useState(() => {
		const saved = localStorage.getItem(STORAGE_KEY);
		return saved ? JSON.parse(saved).isGoalOpen : false;
	});

	const [isRunning, setIsRunning] = useState(false);
	const [showResetModal, setShowResetModal] = useState(false);
	const [showEditModal, setShowEditModal] = useState(false);

	// Estados temporários para o modal de edição
	const [tempEditHours, setTempEditHours] = useState(0);
	const [tempEditMinutes, setTempEditMinutes] = useState(0);

	const timerRef = useRef<number | null>(null);

	const goalSeconds = goalHours * 3600 + goalMinutes * 60;
	const timeLeft = Math.max(0, goalSeconds - timeFocused);

	// Salvar no localStorage
	useEffect(() => {
		const dataToSave = {
			goalHours,
			goalMinutes,
			timeLeft,
			isGoalOpen,
		};
		localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
	}, [goalHours, goalMinutes, timeLeft, isGoalOpen]);

	// Lógica do Timer
	useEffect(() => {
		if (isRunning && timeLeft > 0) {
			timerRef.current = window.setInterval(() => {
				setTimeFocused((prev) => {
					const next = prev + 1;
					if (next >= goalSeconds) {
						setIsRunning(false);
						return goalSeconds;
					}
					return next;
				});
			}, 1000);
		} else {
			if (timerRef.current) {
				clearInterval(timerRef.current);
				timerRef.current = null;
			}
		}

		return () => {
			if (timerRef.current) {
				clearInterval(timerRef.current);
				timerRef.current = null;
			}
		};
	}, [isRunning, timeLeft, goalSeconds]);

	const progress =
		goalSeconds > 0 ? Math.max(0, Math.min((timeFocused / goalSeconds) * 100, 100)) : 0;

	const formatDisplayTime = (seconds: number) => {
		if (seconds < 60 && seconds > 0) {
			return seconds.toString().padStart(2, "0");
		}
		const h = Math.floor(seconds / 3600);
		const m = Math.floor((seconds % 3600) / 60);
		return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
	};

	const handleReset = () => {
		setIsRunning(false);
		setGoalHours(0);
		setGoalMinutes(0);
		setTimeFocused(0);
		setShowResetModal(false);
		localStorage.removeItem(STORAGE_KEY);
	};

	const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
		e.target.select();
	};

	const limitValue = (val: string, max: number) => {
		const limitedStr = val.slice(0, 2);
		const parsed = parseInt(limitedStr) || 0;
		return Math.max(0, Math.min(max, parsed));
	};

	const openEditModal = () => {
		setTempEditHours(Math.floor(timeLeft / 3600));
		setTempEditMinutes(Math.floor((timeLeft % 3600) / 60));
		setShowEditModal(true);
	};

	const handleSaveEdit = () => {
		const requestedTimeLeft = tempEditHours * 3600 + tempEditMinutes * 60;
		const newTimeFocused = Math.max(0, goalSeconds - requestedTimeLeft);
		setTimeFocused(newTimeFocused);
		setShowEditModal(false);
	};

	const isFinished = timeLeft === 0 && goalSeconds > 0;

	const toggleGoal = () => {
		if (!isRunning) {
			setIsGoalOpen(!isGoalOpen);
		}
	};

	return (
		<div className="container">
			<div className="card">
				<h1>Foco Restante:</h1>

				<div className={`timer-display ${timeLeft < 60 && timeLeft > 0 ? "seconds-view" : ""}`}>
					{formatDisplayTime(timeLeft)}
				</div>

				<div className="progress-section">
					<div className="progress-container">
						<div className="progress-bar" style={{ width: `${progress}%` }}></div>
						<span className="progress-text">{progress.toFixed(0)}%</span>
					</div>
				</div>

				<div className="controls">
					<button
						className={`btn ${isRunning ? "btn-pause" : isFinished ? "btn-finished" : "btn-start"}`}
						onClick={() => setIsRunning(!isRunning)}
						disabled={
							isGoalOpen || (goalSeconds === 0 && !isFinished) || (isFinished && !isRunning)
						}
						title={
							isGoalOpen
								? "Feche os Ajustes para iniciar"
								: goalSeconds === 0
									? "Defina uma meta"
									: ""
						}>
						{isRunning
							? "Pausar"
							: isFinished
								? "Fim do Foco"
								: timeLeft < goalSeconds && timeLeft > 0
									? "Retomar"
									: "Iniciar"}
					</button>
				</div>

				<div
					className={`goal-accordion ${isGoalOpen ? "open" : ""} ${isRunning ? "disabled" : ""}`}>
					<button
						className="accordion-header"
						onClick={toggleGoal}
						disabled={isRunning}
						title={isRunning ? "Pause o timer para ajustar" : ""}>
						<span className="spacer"></span>
						Ajustes
						<span className="chevron">{isGoalOpen ? "▲" : "▼"}</span>
					</button>

					{isGoalOpen && (
						<div className="accordion-content">
							<div className="goal-settings">
								<h3>Meta do dia:</h3>
								<div className="goal-inputs">
									<div className="input-group">
										<label>Horas</label>
										<input
											type="number"
											value={goalHours}
											onFocus={handleFocus}
											onChange={(e) => setGoalHours(limitValue(e.target.value, 20))}
										/>
									</div>
									<div className="input-group">
										<label>Minutos</label>
										<input
											type="number"
											value={goalMinutes}
											onFocus={handleFocus}
											onChange={(e) => setGoalMinutes(limitValue(e.target.value, 59))}
										/>
									</div>
								</div>
							</div>

							<div className="accordion-actions-row">
								<div className="action-item">
									<button
										className="icon-btn edit-btn"
										onClick={openEditModal}
										title="Editar tempo manualmente">
										<svg
											viewBox="0 0 24 24"
											width="20"
											height="20"
											stroke="currentColor"
											strokeWidth="2"
											fill="none"
											strokeLinecap="round"
											strokeLinejoin="round">
											<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
											<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
										</svg>
									</button>
								</div>

								<div className="action-item">
									<button
										className="icon-btn reset-btn"
										onClick={() => setShowResetModal(true)}
										title="Resetar dia">
										<svg
											viewBox="0 0 24 24"
											width="24"
											height="24"
											stroke="currentColor"
											strokeWidth="2"
											fill="none"
											strokeLinecap="round"
											strokeLinejoin="round">
											<polyline points="23 4 23 10 17 10"></polyline>
											<path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
										</svg>
									</button>
								</div>
							</div>
						</div>
					)}
				</div>

				{/* Modal de Reset */}
				{showResetModal && (
					<div className="modal-overlay">
						<div className="modal">
							<h2>Confirmar Reset</h2>
							<p>Você tem certeza que deseja resetar todas as métricas do dia?</p>
							<div className="modal-actions">
								<button className="btn btn-cancel-pastel" onClick={() => setShowResetModal(false)}>
									Cancelar
								</button>
								<button className="btn btn-confirm-pastel" onClick={handleReset}>
									Confirmar
								</button>
							</div>
						</div>
					</div>
				)}

				{/* Modal de Edição Manual */}
				{showEditModal && (
					<div className="modal-overlay">
						<div className="modal">
							<h2>Ajuste de tempo:</h2>
							<div className="goal-inputs" style={{ marginTop: "20px" }}>
								<div className="input-group">
									<label>Horas</label>
									<input
										type="number"
										value={tempEditHours}
										onFocus={handleFocus}
										onChange={(e) => setTempEditHours(limitValue(e.target.value, 20))}
									/>
								</div>
								<div className="input-group">
									<label>Minutos</label>
									<input
										type="number"
										value={tempEditMinutes}
										onFocus={handleFocus}
										onChange={(e) => setTempEditMinutes(limitValue(e.target.value, 59))}
									/>
								</div>
							</div>
							<div className="modal-actions" style={{ marginTop: "30px" }}>
								<button className="btn btn-confirm-pastel" onClick={handleSaveEdit}>
									Salvar
								</button>
								<button className="btn btn-cancel-pastel" onClick={() => setShowEditModal(false)}>
									Cancelar
								</button>
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}

export default App;
