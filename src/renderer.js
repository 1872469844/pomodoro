// ===== 番茄钟渲染进程 =====

const PHASES = {
  work:       { duration: 25 * 60, label: '🍅 专注工作中...', next: null },
  shortBreak: { duration: 5 * 60,  label: '🌿 短暂休息一下~', next: 'work' },
  longBreak:  { duration: 15 * 60, label: '💤 长休息，放松吧~', next: 'work' }
}

// 状态
let currentPhase = 'work'
let timeLeft = PHASES.work.duration
let totalTime = PHASES.work.duration
let isRunning = false
let timerInterval = null
let pomodoroCount = 0

// DOM 元素
const timerText     = document.getElementById('timerText')
const ringProgress  = document.getElementById('ringProgress')
const startBtn      = document.getElementById('startBtn')
const resetBtn      = document.getElementById('resetBtn')
const skipBtn       = document.getElementById('skipBtn')
const closeBtn      = document.getElementById('closeBtn')
const phaseLabel    = document.getElementById('phaseLabel')
const tomatoWrapper = document.getElementById('tomatoWrapper')
const countTomatoes = document.getElementById('countTomatoes')
const phaseTabs     = document.querySelectorAll('.phase-tab')
const mouth         = document.querySelector('.mouth')

// 圆环周长
const CIRCUMFERENCE = 2 * Math.PI * 90 // r=90
ringProgress.style.strokeDasharray = CIRCUMFERENCE

// ===== 格式化时间 =====
function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

// ===== 更新界面 =====
function updateDisplay() {
  timerText.textContent = formatTime(timeLeft)

  // 更新进度环
  const progress = 1 - (timeLeft / totalTime)
  ringProgress.style.strokeDashoffset = CIRCUMFERENCE * (1 - progress)

  // 更新阶段标签样式
  phaseTabs.forEach(tab => {
    tab.classList.toggle('active', tab.dataset.phase === currentPhase)
  })

  // 更新阶段提示文字
  phaseLabel.textContent = PHASES[currentPhase].label

  // 更新 body 阶段 class
  document.body.className = `phase-${currentPhase}`
  document.querySelector('.title-bar').className = `title-bar phase-${currentPhase}`

  // 更新番茄表情
  updateFace()
}

// ===== 番茄表情 =====
function updateFace() {
  mouth.classList.remove('smile', 'frown', 'working', 'happy')
  if (currentPhase === 'work') {
    if (isRunning) {
      mouth.setAttribute('d', 'M 54 82 L 66 82')
      mouth.style.strokeWidth = '2.5'
    } else {
      mouth.setAttribute('d', 'M 52 80 Q 60 88 68 80')
      mouth.style.strokeWidth = '2'
    }
  } else {
    mouth.setAttribute('d', 'M 50 78 Q 60 90 70 78')
    mouth.style.strokeWidth = '2'
  }
}

// ===== 开始/暂停 =====
function toggleTimer() {
  if (isRunning) {
    pauseTimer()
  } else {
    startTimer()
  }
}

function startTimer() {
  isRunning = true
  document.body.classList.add('running')
  updatePlayPauseIcon()
  updateFace()

  timerInterval = setInterval(() => {
    timeLeft--
    updateDisplay()

    if (timeLeft <= 0) {
      clearInterval(timerInterval)
      timerInterval = null
      isRunning = false
      document.body.classList.remove('running')
      onPhaseComplete()
    }
  }, 1000)
}

function pauseTimer() {
  isRunning = false
  clearInterval(timerInterval)
  timerInterval = null
  document.body.classList.remove('running')
  updatePlayPauseIcon()
  updateFace()
}

// ===== 切换图标 =====
function updatePlayPauseIcon() {
  const play  = startBtn.querySelector('.play-icon')
  const pause = startBtn.querySelector('.pause-icon')
  if (isRunning) {
    play.style.display  = 'none'
    pause.style.display = 'block'
  } else {
    play.style.display  = 'block'
    pause.style.display = 'none'
  }
}

// ===== 重置 =====
function resetTimer() {
  pauseTimer()
  timeLeft = PHASES[currentPhase].duration
  totalTime = timeLeft
  updateDisplay()
}

// ===== 跳过 =====
function skipPhase() {
  pauseTimer()
  switchToNextPhase()
}

// ===== 阶段完成 =====
function onPhaseComplete() {
  // 庆祝动画
  document.body.classList.add('celebrating')
  setTimeout(() => document.body.classList.remove('celebrating'), 1800)

  // 播放提示音
  playDing()

  // 发送通知
  sendNotification()

  // 如果是工作阶段完成，增加番茄计数
  if (currentPhase === 'work') {
    pomodoroCount++
    addMiniTomato()
  }

  // 切换到下一阶段
  switchToNextPhase()
}

// ===== 切换阶段 =====
function switchToNextPhase() {
  if (currentPhase === 'work') {
    // 每4个番茄长休息，否则短休息
    currentPhase = (pomodoroCount > 0 && pomodoroCount % 4 === 0) ? 'longBreak' : 'shortBreak'
  } else {
    currentPhase = 'work'
  }

  timeLeft = PHASES[currentPhase].duration
  totalTime = timeLeft
  updateDisplay()
  updatePlayPauseIcon()
}

// ===== 手动切换阶段标签 =====
function switchToPhase(phase) {
  pauseTimer()
  currentPhase = phase
  timeLeft = PHASES[phase].duration
  totalTime = timeLeft
  updateDisplay()
  updatePlayPauseIcon()
}

// ===== 添加小番茄图标 =====
function addMiniTomato() {
  const span = document.createElement('span')
  span.className = 'mini-tomato'
  span.textContent = '🍅'
  countTomatoes.appendChild(span)
}

// ===== Web Audio API 提示音 =====
function playDing() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()

    // 两个音调叠加，模拟"叮"声
    const playTone = (freq, startTime, duration) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.3, startTime)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration)
      osc.start(startTime)
      osc.stop(startTime + duration)
    }

    const now = ctx.currentTime
    playTone(830, now, 0.4)       // 第一声
    playTone(1050, now + 0.15, 0.4) // 第二声（高八度叠加）
    playTone(830, now + 0.5, 0.5)  // 回响
  } catch (e) {
    // 静默失败
  }
}

// ===== 系统通知 =====
function sendNotification() {
  const messages = {
    work:       { title: '🍅 番茄完成！', body: '辛苦了，休息一下吧~' },
    shortBreak: { title: '🌿 休息结束！', body: '准备好了吗？继续加油~' },
    longBreak:  { title: '💤 长休息结束！', body: '充电完毕，继续战斗吧~' }
  }
  const msg = messages[currentPhase]

  if ('Notification' in window) {
    if (Notification.permission === 'granted') {
      new Notification(msg.title, { body: msg.body })
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(perm => {
        if (perm === 'granted') {
          new Notification(msg.title, { body: msg.body })
        }
      })
    }
  }
}

// ===== 请求通知权限 =====
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission()
}

// ===== 事件绑定 =====
startBtn.addEventListener('click', toggleTimer)
resetBtn.addEventListener('click', resetTimer)
skipBtn.addEventListener('click', skipPhase)
closeBtn.addEventListener('click', () => window.close())

phaseTabs.forEach(tab => {
  tab.addEventListener('click', () => switchToPhase(tab.dataset.phase))
})

// ===== 键盘快捷键 =====
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault()
    toggleTimer()
  } else if (e.code === 'KeyR') {
    resetTimer()
  } else if (e.code === 'KeyS') {
    skipPhase()
  }
})

// ===== 初始化界面 =====
updateDisplay()
