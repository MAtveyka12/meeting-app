import React, { useEffect, useState } from 'react'
import { API, authHeader } from '../api'
import { useNotifications } from '../contexts/NotificationContext'

const allowedResearchAreas = [
  'Accounting','Aerospace Engineering','AgriTech','AI','Anthropology','Applied Mathematics','Artificial Intelligence','Astronomy','Automation Testing','Automotive Engineering','AWS','Backend Development','Behavioral Science','Big Data','Bioinformatics','Biochemistry','Bioengineering','Biology','Biomedical Engineering','Biophysics','Blockchain Security','Blockchain Technology','Business Analytics','Business Development','Business Intelligence','Chemical Engineering','Chemistry','Civil Engineering','Cloud Architecture','Cloud Automation','Cloud Computing','Cloud Development','Cloud Operations','Cloud Security','Cognitive Psychology','Cognitive Science','Communication Studies','Computational Biology','Computational Mathematics','Computer Networks','Computer Vision','Control Systems','Cryptography','Cultural Studies','Cybersecurity','Data Analysis','Data Architecture','Data Engineering','Data Mining','Data Science','Data Visualization','Database Administration','Deep Learning','Design','DevOps','Digital Art','Digital Forensics','Digital Humanities','Digital Transformation','E-commerce','Edge AI','Edge Computing','Education','Educational Technology','Electrical Engineering','Embedded Systems','Energy Systems','Engineering Management','Environmental Science','Epidemiology','Ethical Hacking','Explainable AI','Experimental Physics','FinTech','Finance','Frontend Development','Full-Stack Development','Game Design','Game Development','Game Theory','Genetics','Geophysics','Google Cloud Platform','Graphic Design','Green Technologies','Groovy','Healthcare Management','Health Tech','History','HCI','Human-Computer Interaction','Human Factors','Humanities','Industrial Engineering','Information Security','Information Systems','Information Technology','Innovation Management','Interaction Design','International Relations','Internet of Things','IoT','IT Infrastructure','IT Management','IT Project Management','IT Support','Keras','Kubernetes','Language Technology','Lean Startup','Legal Tech','Linguistics','Machine Learning','Management','Manufacturing Engineering','Marketing','Materials Science','Mathematics','Matplotlib','Maykop','Mechanical Engineering','Mechatronics','Medicine','Meteorology','Microbiology','Mobile Development','Motion Design','Nanotechnology','Natural Language Processing','Network Engineering','Network Security','Neuroscience','Neural Networks','Numpy','Nutrition Science','Operations Research','Optimization','Organizational Behavior','Penetration Testing','Petroleum Engineering','Pharmacology','Philosophy','Physics','Political Science','Probability Theory','Product Design','Product Management','Project Management','Propulsion Engineering','Psychology','Public Health','Pure Mathematics','PyTorch','Quantum Computing','Quality Assurance','Quantitative Analysis','Quantitative Finance','Quantum Physics','Quantum Technology','Recommendation Systems','Reinforcement Learning','Renewable Energy','Reproducible Science','Risk Management','Robotics','Security Engineering','Serverless Computing','Site Reliability Engineering','Smart Cities','Sociology','Software Engineering','Software Testing','Solar Energy','Space Technology','Speech Recognition','Statistical Modeling','Statistics','Strategic Management','Structural Engineering','Supply Chain Management','Sustainable Energy','Systems Administration','Systems Programming','Technology Entrepreneurship','Technology Management','Theoretical Physics','Threat Intelligence','Time Series Analysis','UI/UX Design','Urology','Urban Studies','UX Strategy','Venture Capital','Video Game Design','Virtualization','Visual Communication','Web Development','Wireless Networks'
]

const allowedInstitutions = [
  'Bauman Moscow State Technical University','Belgorod State University','Far Eastern Federal University','Financial University under the Government of the Russian Federation','Gubkin Russian State University of Oil and Gas','Higher School of Economics National Research University','Immanuel Kant Baltic Federal University','Irkutsk National Research Technical University','ITMO University','Ivanovo State University','Kabardino-Balkarian State University','Kaliningrad State Technical University','Kazan Federal University','Kazan National Research Technical University','Kazan National Research Technological University','Kemerovo State University','Kuban State University','Kursk State University','Lobachevsky State University of Nizhni Novgorod','Lomonosov Moscow State University','Mari State University','Mendeleev University of Chemical Technology of Russia','Moscow Aviation Institute','Moscow City University','Moscow Institute of Physics and Technology','Moscow Power Engineering Institute','Moscow State Institute of International Relations (MGIMO)','Moscow State Linguistic University','Moscow State Pedagogical University','Moscow State Technical University of Civil Aviation','Moscow State University of Civil Engineering','Moscow State University of Technology “STANKIN”','Moscow Technical University of Communications and Informatics','National Research Mordovia State University','National Research Nuclear University MEPhI','National Research Ogarev Mordovia State University','National Research Tomsk Polytechnic University','National Research Tomsk State University','National University of Science and Technology MISIS','North Caucasus Federal University','North-Eastern Federal University','Northern (Arctic) Federal University','Novosibirsk State Technical University','Novosibirsk State University','Omsk State Technical University','Orenburg State University','Pacific National University','Penza State University','Perm National Research Polytechnic University','Perm State University','Peter the Great St. Petersburg Polytechnic University','Plekhanov Russian University of Economics','RANEPA (Russian Presidential Academy of National Economy and Public Administration)','Rostov State University of Economics','Russian State Agrarian University – Moscow Timiryazev Agricultural Academy','Russian State Social University','Russian State University for the Humanities','Russian Technological University (MIREA)','Saint Petersburg Electrotechnical University “LETI”','Saint Petersburg Mining University','Saint Petersburg State Marine Technical University','Saint Petersburg State Technological Institute','Saint Petersburg State University','Saint Petersburg State University of Aerospace Instrumentation','Saint Petersburg State University of Architecture and Civil Engineering','Samara National Research University','Saratov State University','Sechenov University (First Moscow State Medical University)','Siberian Federal University','South Ural State University','Southern Federal University','Stavropol State Agrarian University','Tambov State Technical University','Togliatti State University','Tomsk State University of Control Systems and Radioelectronics','Tula State University','Tyumen State University','Ufa State Aviation Technical University','Ural Federal University','Volgograd State Technical University','Volgograd State University','Voronezh State Technical University','Voronezh State University','Vyatka State University','Yaroslavl State University'
]

export default function Preferences() {
  const [form, setForm] = useState<any>({})
  const [saved, setSaved] = useState(false)
  const [showAreas, setShowAreas] = useState(false)
  const [showInstitutions, setShowInstitutions] = useState(false)
  const { success, error: showError } = useNotifications()

  useEffect(() => {
    (async () => {
      const r = await fetch(`${API.profile}/api/v1/me/preferences`, { headers: { ...authHeader() } })
      if (r.ok) setForm(await r.json())
    })()
  }, [])

  const toggleArea = (area: string) => {
    const currentAreas = form.preferred_areas || []
    if (currentAreas.includes(area)) {
      setForm({...form, preferred_areas: currentAreas.filter((a: string) => a !== area)})
    } else {
      setForm({...form, preferred_areas: [...currentAreas, area]})
    }
  }

  const toggleInstitution = (institution: string) => {
    const currentInstitutions = form.preferred_institutions || []
    if (currentInstitutions.includes(institution)) {
      setForm({...form, preferred_institutions: currentInstitutions.filter((i: string) => i !== institution)})
    } else {
      setForm({...form, preferred_institutions: [...currentInstitutions, institution]})
    }
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault()
    setSaved(false)
    
    try {
      const r = await fetch(`${API.profile}/api/v1/me/preferences`, { 
        method:'PUT', 
        headers: { 'Content-Type':'application/json', ...authHeader() }, 
        body: JSON.stringify(form) 
      })
      
      if (r.ok) {
        setSaved(true)
        success(
          '⚙️ Настройки обновлены',
          'Ваши предпочтения сохранены. Рекомендации будут обновлены.',
          4000
        )
      } else {
        showError(
          'Ошибка сохранения',
          'Не удалось сохранить настройки. Попробуйте еще раз.',
          5000
        )
      }
    } catch (error) {
      console.error('Error saving preferences:', error)
      showError(
        'Ошибка сети',
        'Проблемы с подключением. Проверьте интернет.',
        5000
      )
    }
  }

  return (
    <form onSubmit={onSave} className="space-y-6 bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-2xl p-6 shadow-lg">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">⚙️ Настройки поиска</h2>
        <p className="text-gray-600">Настройте свои предпочтения для поиска подходящих партнеров</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Роли */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">🎭 Предпочитаемые роли</label>
          <select 
            className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200" 
            value={form.preferred_roles?.[0] || ''} 
            onChange={e=>setForm({...form,preferred_roles: e.target.value ? [e.target.value] : []})}
            aria-label="Предпочитаемые роли"
          >
            <option value="">Выберите роль</option>
            <option value="student">Студент</option>
            <option value="professor">Профессор</option>
          </select>
        </div>

        {/* Минимальный опыт */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">📊 Минимальный опыт (лет)</label>
          <input 
            className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200" 
            type="number" 
            min="0"
            placeholder="0" 
            value={form.min_experience||0} 
            onChange={e=>{
              const value = Math.max(0, Number(e.target.value))
              setForm({...form,min_experience: value})
            }} 
          />
          <div className="text-xs text-gray-500 mt-1">Минимальное значение: 0 лет</div>
        </div>
      </div>

      {/* Области исследований */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">🔬 Интересующие области исследований</label>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAreas(!showAreas)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-left flex items-center justify-between"
          >
            <span className="text-gray-500">
              {form.preferred_areas?.length > 0 
                ? `Выбрано областей: ${form.preferred_areas.length}` 
                : 'Выберите области исследований'
              }
            </span>
            <span className="text-gray-400">{showAreas ? '▲' : '▼'}</span>
          </button>
          
          {showAreas && (
            <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">
              <div className="p-3">
                <div className="grid grid-cols-1 gap-2">
                  {allowedResearchAreas.map(area => (
                    <label key={area} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.preferred_areas?.includes(area) || false}
                        onChange={() => toggleArea(area)}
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
        {form.preferred_areas?.length > 0 && (
          <div className="mt-3 p-3 bg-blue-50 rounded-lg">
            <div className="text-sm font-medium text-blue-800 mb-2">Выбранные области:</div>
            <div className="flex flex-wrap gap-2">
              {form.preferred_areas.map((area: string, index: number) => (
                <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                  {area}
                  <button
                    type="button"
                    onClick={() => toggleArea(area)}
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

      {/* Вузы */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">🏛️ Предпочитаемые вузы</label>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowInstitutions(!showInstitutions)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-left flex items-center justify-between"
          >
            <span className="text-gray-500">
              {form.preferred_institutions?.length > 0 
                ? `Выбрано вузов: ${form.preferred_institutions.length}` 
                : 'Выберите вузы'
              }
            </span>
            <span className="text-gray-400">{showInstitutions ? '▲' : '▼'}</span>
          </button>
          
          {showInstitutions && (
            <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">
              <div className="p-3">
                <div className="grid grid-cols-1 gap-2">
                  {allowedInstitutions.map(institution => (
                    <label key={institution} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.preferred_institutions?.includes(institution) || false}
                        onChange={() => toggleInstitution(institution)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{institution}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Выбранные вузы */}
        {form.preferred_institutions?.length > 0 && (
          <div className="mt-3 p-3 bg-green-50 rounded-lg">
            <div className="text-sm font-medium text-green-800 mb-2">Выбранные вузы:</div>
            <div className="flex flex-wrap gap-2">
              {form.preferred_institutions.map((institution: string, index: number) => (
                <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                  {institution}
                  <button
                    type="button"
                    onClick={() => toggleInstitution(institution)}
                    className="ml-1 text-green-600 hover:text-green-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-center pt-4">
        <button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-3 px-8 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl">
          💾 Сохранить настройки
        </button>
      </div>
      
    </form>
  )
}


