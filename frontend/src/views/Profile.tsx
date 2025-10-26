import React, { useEffect, useState } from 'react'
import { API, authHeader } from '../api'
import { useNotifications } from '../contexts/NotificationContext'

const allowedLocations = [
  'Abakan','Achinsk','Almetyevsk','Anapa','Angarsk','Arkhangelsk','Armavir','Arzamas','Astrakhan','Balakovo','Balashikha','Barnaul','Belgorod','Berdsk','Biysk','Blagoveshchensk','Bratsk','Bryansk','Cheboksary','Chelyabinsk','Cherepovets','Chita','Derbent','Dimitrovgrad','Dolgoprudny','Domodedovo','Dzerzhinsk','Elektrostal','Elista','Engels','Gelendzhik','Grozny','Gubkin','Gatchina','Ivanovo','Izhevsk','Kaliningrad','Kaluga','Kamensk-Uralsky','Kemerovo','Khasavyurt','Khimki','Kirov','Kislovodsk','Kolomna','Korolyov','Kostroma','Kovrov','Krasnodar','Krasnogorsk','Krasnoyarsk','Kropotkin','Kurgan','Kursk','Kuznetsk','Lipetsk','Lyubertsy','Magnitogorsk','Maykop','Makhachkala','Miass','Minusinsk','Moscow','Murmansk','Mytishchi','Naberezhnye Chelny','Nakhodka','Nalchik','Nazran','Nevinnomyssk','Nizhnekamsk','Nizhnevartovsk','Nizhny Novgorod','Noginsk','Norilsk','Novocheboksarsk','Novocherkassk','Novokuznetsk','Novomoskovsk','Novorossiysk','Novosibirsk','Novy Urengoy','Omsk','Orekhovo-Zuyevo','Orenburg','Orsk','Penza','Perm','Petrozavodsk','Pyatigorsk','Pskov','Pushkino','Ramenskoye','Reutov','Rostov-on-Don','Rubtsovsk','Ryazan','Saint Petersburg','Salavat','Samara','Saransk','Saratov','Severodvinsk','Shakhty','Shchyolkovo','Smolensk','Sochi','Solikamsk','Sokol','Stary Oskol','Stavropol','Sterlitamak','Surgut','Syktyvkar','Taganrog','Tambov','Tikhvin','Tolyatti','Tomsk','Tula','Tver','Tyumen','Ufa','Ukhta','Ulan-Ude','Ulyanovsk','Ussuriysk','Veliky Novgorod','Velikiye Luki','Verkhnyaya Pyshma','Vidnoye','Vladimir','Vladikavkaz','Vladivostok','Volgodonsk','Volgograd','Vologda','Volzhsky','Voronezh','Votkinsk','Yakutsk','Yalta','Yaroslavl','Yegoryevsk','Yessentuki','Yoshkar-Ola','Zelenodolsk','Zelenograd','Zhukovsky'
]

const allowedResearchAreas = [
  'Accounting','Aerospace Engineering','AgriTech','AI','Anthropology','Applied Mathematics','Artificial Intelligence','Astronomy','Automation Testing','Automotive Engineering','AWS','Backend Development','Behavioral Science','Big Data','Bioinformatics','Biochemistry','Bioengineering','Biology','Biomedical Engineering','Biophysics','Blockchain Security','Blockchain Technology','Business Analytics','Business Development','Business Intelligence','Chemical Engineering','Chemistry','Civil Engineering','Cloud Architecture','Cloud Automation','Cloud Computing','Cloud Development','Cloud Operations','Cloud Security','Cognitive Psychology','Cognitive Science','Communication Studies','Computational Biology','Computational Mathematics','Computer Networks','Computer Vision','Control Systems','Cryptography','Cultural Studies','Cybersecurity','Data Analysis','Data Architecture','Data Engineering','Data Mining','Data Science','Data Visualization','Database Administration','Deep Learning','Design','DevOps','Digital Art','Digital Forensics','Digital Humanities','Digital Transformation','E-commerce','Edge AI','Edge Computing','Education','Educational Technology','Electrical Engineering','Embedded Systems','Energy Systems','Engineering Management','Environmental Science','Epidemiology','Ethical Hacking','Explainable AI','Experimental Physics','FinTech','Finance','Frontend Development','Full-Stack Development','Game Design','Game Development','Game Theory','Genetics','Geophysics','Google Cloud Platform','Graphic Design','Green Technologies','Groovy','Healthcare Management','Health Tech','History','HCI','Human-Computer Interaction','Human Factors','Humanities','Industrial Engineering','Information Security','Information Systems','Information Technology','Innovation Management','Interaction Design','International Relations','Internet of Things','IoT','IT Infrastructure','IT Management','IT Project Management','IT Support','Keras','Kubernetes','Language Technology','Lean Startup','Legal Tech','Linguistics','Machine Learning','Management','Manufacturing Engineering','Marketing','Materials Science','Mathematics','Matplotlib','Maykop','Mechanical Engineering','Mechatronics','Medicine','Meteorology','Microbiology','Mobile Development','Motion Design','Nanotechnology','Natural Language Processing','Network Engineering','Network Security','Neuroscience','Neural Networks','Numpy','Nutrition Science','Operations Research','Optimization','Organizational Behavior','Penetration Testing','Petroleum Engineering','Pharmacology','Philosophy','Physics','Political Science','Probability Theory','Product Design','Product Management','Project Management','Propulsion Engineering','Psychology','Public Health','Pure Mathematics','PyTorch','Quantum Computing','Quality Assurance','Quantitative Analysis','Quantitative Finance','Quantum Physics','Quantum Technology','Recommendation Systems','Reinforcement Learning','Renewable Energy','Reproducible Science','Risk Management','Robotics','Security Engineering','Serverless Computing','Site Reliability Engineering','Smart Cities','Sociology','Software Engineering','Software Testing','Solar Energy','Space Technology','Speech Recognition','Statistical Modeling','Statistics','Strategic Management','Structural Engineering','Supply Chain Management','Sustainable Energy','Systems Administration','Systems Programming','Technology Entrepreneurship','Technology Management','Theoretical Physics','Threat Intelligence','Time Series Analysis','UI/UX Design','Urology','Urban Studies','UX Strategy','Venture Capital','Video Game Design','Virtualization','Visual Communication','Web Development','Wireless Networks'
]

const allowedEducationLevels = [
  'Secondary General Education',
  'Secondary Vocational Education', 
  'Bachelor\'s Degree',
  'Specialist\'s Degree',
  'Master\'s Degree',
  'Postgraduate Studies (Aspirantura)',
  'Candidate of Sciences Degree (PhD Equivalent)',
  'Doctor of Sciences Degree (Higher Doctorate)',
  'Postdoctoral Research'
]

const allowedSkills = [
  'Accounting','Adaptability','Administration','Adobe Illustrator','Adobe Photoshop','Agile Methodologies','Algorithms','Analytical Thinking','Android Development','Angular','Animation','API Development','App Design','App Development','Artificial Intelligence','ASP.NET','Attention to Detail','AutoCAD','Automation','AWS','Backend Development','Big Data','Blockchain','Blogging','Business Analysis','Business Communication','Business Development','Business Intelligence','C Programming','C#','C++','CAD Design','Canva','ChatGPT','Chemistry','Cloud Architecture','Cloud Computing','Cloud Security','Coaching','Communication','Competitive Analysis','Computer Literacy','Conflict Resolution','Content Creation','Content Marketing','Continuous Integration','Copywriting','Creative Problem Solving','Creativity','Critical Thinking','CRM Systems','CSS','Customer Relations','Customer Support','Cybersecurity','Data Analysis','Data Architecture','Data Cleaning','Data Engineering','Data Mining','Data Science','Data Structures','Data Visualization','Database Administration','Decision Making','Deep Learning','Design Thinking','DevOps','Django','Digital Art','Digital Marketing','Diplomacy','Discrete Mathematics','Docker','Documentation','E-commerce','Economics','Editing','Electrical Engineering','Electronics','Email Marketing','Embedded Systems','Empathy','English Proficiency','Entrepreneurship','Environmental Science','Event Management','Excel','Experimental Design','Express.js','Figma','Financial Analysis','Financial Management','FinTech','Flask','Forecasting','Frontend Development','Full-Stack Development','Game Design','Game Development','Git','GitHub','Goal Setting','GoLang','Google Ads','Google Analytics','Graphic Design','HTML','Human Resources','Illustration','Industrial Design','Information Security','Information Systems','Innovation','Interpersonal Communication','Interviewing','iOS Development','IT Management','IT Support','Java','JavaScript','JIRA','JSON','Kotlin','Kubernetes','Lab Research','Leadership','Lean Management','Linux','Machine Learning','Management','Manual Testing','Manufacturing','Marketing','Market Research','Mathematics','MATLAB','Mechanical Engineering','Mechatronics','Medical Research','Mentoring','MERN Stack','Microbiology','Microsoft Office','Mobile Development','MongoDB','Motion Design','Negotiation','Neural Networks','Network Administration','Network Security','Node.js','Nonlinear Optimization','Objective-C','Observation','Online Teaching','Operations Management','Organizational Skills','Pascal','Penetration Testing','Performance Analysis','Perseverance','Photoshop','PHP','Physics','Planning','Power BI','PowerPoint','Predictive Modeling','Presentation Skills','Problem Solving','Product Design','Product Management','Programming','Project Coordination','Project Management','Prototyping','Public Relations','Python','Quality Assurance','R Programming','React','React Native','Regression Analysis','Reinforcement Learning','Reporting','Research','Resilience','REST API','Risk Management','Robotics','Ruby','Rust','SAP','Scala','Scientific Writing','SEO','Shell Scripting','Sketch','Social Media Management','Software Architecture','Software Design','Software Development','Software Engineering','Software Testing','SolidWorks','Solution Architecture','SPSS','SQL','Stakeholder Management','Statistics','Strategic Planning','Stress Management','Structural Analysis','Supply Chain Management','Swift','Systems Administration','Systems Analysis','Systems Design','Tailwind CSS','Team Leadership','Teamwork','Technical Documentation','Technical Support','TensorFlow','Test Automation','Time Management','Troubleshooting','Tutoring','TypeScript','UI Design','UI/UX Design','UML','Unity','Unreal Engine','Usability Testing','UX Design','Video Editing','Virtualization','Visual Communication','Vue.js','Web Design','Web Development','Windows Administration','WordPress','Writing','XML'
]

export default function Profile() {
  const [form, setForm] = useState<any>({})
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)
  const [locationError, setLocationError] = useState<string>('')
  const [researchAreaError, setResearchAreaError] = useState<string>('')
  const [showResearchAreas, setShowResearchAreas] = useState(false)
  const [showSkills, setShowSkills] = useState(false)
  const { success, error: showError } = useNotifications()

  useEffect(() => {
    (async () => {
      const r = await fetch(`${API.profile}/api/v1/me/profile`, { headers: { ...authHeader() } })
      if (r.ok) setForm(await r.json());
      setLoading(false)
    })()
  }, [])

  function validateLocation(value: string) {
    if (!value) { setLocationError(''); return }
    if (!allowedLocations.includes(value)) {
      setLocationError('Выберите город из списка')
    } else {
      setLocationError('')
    }
  }

  function validateResearchArea(value: string) {
    if (!value) { setResearchAreaError(''); return }
    if (!allowedResearchAreas.includes(value)) {
      setResearchAreaError('Выберите область из списка')
    } else {
      setResearchAreaError('')
    }
  }

  const toggleResearchArea = (area: string) => {
    const currentAreas = form.research_areas || []
    if (currentAreas.includes(area)) {
      setForm({...form, research_areas: currentAreas.filter((a: string) => a !== area)})
    } else {
      setForm({...form, research_areas: [...currentAreas, area]})
    }
  }

  const toggleSkill = (skill: string) => {
    const currentSkills = form.skills || []
    if (currentSkills.includes(skill)) {
      setForm({...form, skills: currentSkills.filter((s: string) => s !== skill)})
    } else {
      setForm({...form, skills: [...currentSkills, skill]})
    }
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault()
    setSaved(false)
    if (form.location && !allowedLocations.includes(form.location)) {
      setLocationError('Выберите город из списка')
      return
    }
    if (form.research_area && !allowedResearchAreas.includes(form.research_area)) {
      setResearchAreaError('Выберите область из списка')
      return
    }
    
    try {
      const r = await fetch(`${API.profile}/api/v1/me/profile`, { 
        method:'PUT', 
        headers: { 'Content-Type':'application/json', ...authHeader() }, 
        body: JSON.stringify(form) 
      })
      
      if (r.ok) {
        setSaved(true)
        success(
          '✅ Профиль обновлен',
          'Ваши данные успешно сохранены. Рекомендации будут обновлены.',
          4000
        )
      } else {
        showError(
          'Ошибка сохранения',
          'Не удалось сохранить профиль. Попробуйте еще раз.',
          5000
        )
      }
    } catch (error) {
      console.error('Error saving profile:', error)
      showError(
        'Ошибка сети',
        'Проблемы с подключением. Проверьте интернет.',
        5000
      )
    }
  }

  if (loading) return <div>Загрузка…</div>
  const saveDisabled = !!locationError || !!researchAreaError
  return (
    <form onSubmit={onSave} className="space-y-6 bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-2xl p-6 shadow-lg">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">👤 Профиль</h2>
        <p className="text-gray-600">Заполните информацию о себе для лучших рекомендаций</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* ФИО */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">👤 ФИО</label>
          <input 
            className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200" 
            placeholder="Введите ваше полное имя" 
            value={form.name||''} 
            onChange={e=>setForm({...form,name:e.target.value})} 
          />
        </div>

        {/* Роль */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">🎭 Роль</label>
          <select 
            className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200" 
            value={form.role||''} 
            onChange={e=>setForm({...form,role:e.target.value})}
            aria-label="Роль"
          >
            <option value="">Выберите роль</option>
            <option value="student">Студент</option>
            <option value="professor">Профессор</option>
          </select>
        </div>

        {/* Основная область */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">🔬 Основная область исследований</label>
          <input 
            className={`w-full border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${researchAreaError ? 'border-red-400' : 'border-gray-200'}`} 
            placeholder="Основная область" 
            value={form.research_area||''} 
            onChange={e=>{ const v = e.target.value; setForm({...form,research_area:v}); validateResearchArea(v) }} 
            list="allowed-research-areas" 
            aria-label="Основная область"
          />
          <datalist id="allowed-research-areas">
            {allowedResearchAreas.map(area => (
              <option key={area} value={area} />
            ))}
          </datalist>
          {researchAreaError && <div className="text-sm text-red-600 mt-1">{researchAreaError}</div>}
        </div>

        {/* Локация */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">📍 Локация</label>
          <input 
            className={`w-full border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${locationError ? 'border-red-400' : 'border-gray-200'}`} 
            placeholder="Локация" 
            value={form.location||''} 
            onChange={e=>{ const v = e.target.value; setForm({...form,location:v}); validateLocation(v) }} 
            list="allowed-locations" 
            aria-label="Локация"
          />
          <datalist id="allowed-locations">
            {allowedLocations.map(city => (
              <option key={city} value={city} />
            ))}
          </datalist>
          {locationError && <div className="text-sm text-red-600 mt-1">{locationError}</div>}
        </div>

        {/* Опыт работы */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">📊 Опыт работы (лет)</label>
          <input 
            className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200" 
            type="number" 
            min="0"
            placeholder="0" 
            value={form.experience_years||0} 
            onChange={e=>{
              const value = Math.max(0, Number(e.target.value))
              setForm({...form,experience_years: value})
            }} 
          />
          <div className="text-xs text-gray-500 mt-1">Минимальное значение: 0 лет</div>
        </div>

        {/* Уровень образования */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">🎓 Уровень образования</label>
          <select 
            className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200" 
            value={form.education_level||''} 
            onChange={e=>setForm({...form,education_level:e.target.value})}
            aria-label="Уровень образования"
          >
            <option value="">Выберите уровень образования</option>
            {allowedEducationLevels.map(level => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Области исследований */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">🔬 Области исследований</label>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowResearchAreas(!showResearchAreas)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-left flex items-center justify-between"
          >
            <span className="text-gray-500">
              {form.research_areas?.length > 0 
                ? `Выбрано областей: ${form.research_areas.length}` 
                : 'Выберите области исследований'
              }
            </span>
            <span className="text-gray-400">{showResearchAreas ? '▲' : '▼'}</span>
          </button>
          
          {showResearchAreas && (
            <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">
              <div className="p-3">
                <div className="grid grid-cols-1 gap-2">
                  {allowedResearchAreas.map(area => (
                    <label key={area} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.research_areas?.includes(area) || false}
                        onChange={() => toggleResearchArea(area)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{area}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Выбранные области */}
        {form.research_areas?.length > 0 && (
          <div className="mt-3 p-3 bg-blue-50 rounded-lg">
            <div className="text-sm font-medium text-blue-800 mb-2">Выбранные области:</div>
            <div className="flex flex-wrap gap-2">
              {form.research_areas.map((area: string, index: number) => (
                <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                  {area}
                  <button
                    type="button"
                    onClick={() => toggleResearchArea(area)}
                    className="ml-1 text-blue-600 hover:text-blue-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Навыки */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">🛠️ Навыки</label>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowSkills(!showSkills)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-left flex items-center justify-between"
          >
            <span className="text-gray-500">
              {form.skills?.length > 0 
                ? `Выбрано навыков: ${form.skills.length}` 
                : 'Выберите навыки'
              }
            </span>
            <span className="text-gray-400">{showSkills ? '▲' : '▼'}</span>
          </button>
          
          {showSkills && (
            <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">
              <div className="p-3">
                <div className="grid grid-cols-1 gap-2">
                  {allowedSkills.map(skill => (
                    <label key={skill} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.skills?.includes(skill) || false}
                        onChange={() => toggleSkill(skill)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{skill}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Выбранные навыки */}
        {form.skills?.length > 0 && (
          <div className="mt-3 p-3 bg-purple-50 rounded-lg">
            <div className="text-sm font-medium text-purple-800 mb-2">Выбранные навыки:</div>
            <div className="flex flex-wrap gap-2">
              {form.skills.map((skill: string, index: number) => (
                <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">
                  {skill}
                  <button
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className="ml-1 text-purple-600 hover:text-purple-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Публикации */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">📚 Публикации</label>
        <textarea 
          className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200" 
          placeholder="Публикации (каждую с новой строки)" 
          value={(form.publications||[]).join('\n')} 
          onChange={e=>{
            const value = e.target.value
            const publications = value.split('\n').map((s:string)=>s.trim()).filter(Boolean)
            setForm({...form,publications})
          }}
          rows={4}
          aria-label="Публикации"
        />
        <div className="text-xs text-gray-500 mt-1">
          💡 Введите каждую публикацию с новой строки (Enter для новой строки)
        </div>
        {/* Превью публикаций */}
        {(form.publications||[]).length > 0 && (
          <div className="mt-2 p-3 bg-gray-50 rounded-lg">
            <div className="text-sm font-medium text-gray-700 mb-2">📚 Публикации ({form.publications.length}):</div>
            <div className="space-y-1">
              {form.publications.map((pub: string, index: number) => (
                <div key={index} className="text-sm text-gray-600 flex items-start gap-2">
                  <span className="text-blue-500 font-bold">{index + 1}.</span>
                  <span>{pub}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* О себе */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">📝 О себе</label>
        <textarea 
          className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200" 
          rows={4} 
          placeholder="Расскажите о себе, своих интересах и целях" 
          value={form.bio||''} 
          onChange={e=>setForm({...form,bio:e.target.value})} 
        />
      </div>

      <div className="flex justify-center pt-4">
        <button disabled={saveDisabled} className={`bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-3 px-8 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl ${saveDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
          💾 Сохранить профиль
        </button>
      </div>
      
    </form>
  )
}


