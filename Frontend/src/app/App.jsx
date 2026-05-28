import { useState, useMemo, useEffect } from 'react'
import './App.css'
import { Editor } from '@monaco-editor/react'
import { MonacoBinding } from 'y-monaco'
import * as Y from 'yjs'

import { SocketIOProvider } from 'y-socket.io'

function App() {

  const [username, setUsername] = useState(()=>{
    return new URLSearchParams(window.location.search).get('username') || ''
  })

  const [users, setUsers] = useState([])
  const [nameInput, setNameInput] = useState('')
  const [editor, setEditor] = useState(null)

  const ydoc = useMemo(() => new Y.Doc(), [])
  const yText = useMemo(() => ydoc.getText('monaco'), [ydoc])
  

  const handleMount = (editorInstance) => {
    setEditor(editorInstance)
  }

  const handleJoin = (e) => {
    e.preventDefault();
    setUsername(nameInput)
    window.history.pushState({}, '', `?username=${nameInput}`)
  }
  
  useEffect(() => {
    console.log(username)

    if (!username || !editor) {
      return
    }

    const provider = new SocketIOProvider('/', 'monaco', ydoc, { autoConnect: true })

    provider.awareness.setLocalStateField('user', {
      name: username,
      color: `#${Math.floor(Math.random() * 16777215).toString(16)}`
    })

    const updateUsers = () => {
      const states = Array.from(provider.awareness.getStates().values())
      setUsers(states.filter(state => state && state.user).map(state => state.user))
    }

    provider.awareness.on('change', updateUsers)
    updateUsers()

    function handleBeforeUnload() {
      provider.awareness.setLocalStateField('user', null)
    }

    window.addEventListener('beforeunload', handleBeforeUnload)

    const monacoBinding = new MonacoBinding(
      yText,
      editor.getModel(),
      new Set([editor]),
      provider.awareness
    )

    return () => {
      monacoBinding.destroy()
      provider.disconnect()
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [username, editor, yText, ydoc])



  if (!username) {
    return (
      <div className='h-screen w-full bg-gray-950 flex items-center justify-center'>
        <form
          onSubmit={handleJoin}
          className='bg-white p-8 rounded-lg flex flex-col items-center gap-4'
        >
          <div className='flex flex-col gap-4'>
          <input
            type="text"
            placeholder='Enter your username'
            className='p-2 rounded-lg bg-gray-800 text-white'
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
          />
          <button
            className='p-2 rounded-lg bg-amber-500 text-black font-bold'

          >
            Join
          </button>
        </div>
        </form>
      </div>
    )
  }
  return (
    
    <main 
    className="h-screen w-full bg-gray-950 flex gap-4 p-4"
    >
      <aside
        className='h-full w-1/4 bg-amber-50 rounded-lg'
      >

        <h2 className='text-2xl font-bold p-4 border-b border-gray-300'>Users</h2>
        <ul className='p-4 flex flex-col gap-2'>
          {users.map((user, index) => (
            <li key={index} className='flex items-center gap-2'>
              <span
                className='w-3 h-3 rounded-full'
                style={{ backgroundColor: user.color }}
              ></span>
              {user.name}
            </li>
          ))}
        </ul>

      </aside>

      <section
        className='w-3/4 bg-neutral-800 rounded-lg overflow-hidden'
      >
        <Editor
        height="100%"
        defaultLanguage="javascript"
        defaultValue="// Some comment"
        theme='vs-dark'
        onMount={handleMount}
        />

      </section>
    </main>
    
  )
  
}

export default App