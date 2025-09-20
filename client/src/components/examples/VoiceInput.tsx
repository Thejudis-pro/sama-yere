import VoiceInput from '../VoiceInput'

export default function VoiceInputExample() {
  const handleRecordingComplete = (audioBlob: Blob) => {
    console.log('Recording completed, blob size:', audioBlob.size);
  };

  return (
    <div className="p-8 space-y-8">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-4">Voice Input Sizes</h3>
        <div className="flex justify-center gap-8 items-end">
          <VoiceInput 
            size="sm" 
            onRecordingComplete={handleRecordingComplete}
            label="Small"
          />
          <VoiceInput 
            size="md" 
            onRecordingComplete={handleRecordingComplete}
            label="Medium"
          />
          <VoiceInput 
            size="lg" 
            onRecordingComplete={handleRecordingComplete}
            label="Large (Default)"
          />
        </div>
      </div>
    </div>
  )
}