'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  FileText,
  Upload,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  Download,
  ChevronDown,
  ChevronUp,
  Play,
  BarChart,
  Shield,
  FileCheck,
  Settings
} from 'lucide-react'
import { callAIAgent } from '@/lib/aiAgent'
import type { NormalizedAgentResponse } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'

// Agent IDs from workflow
const COMPLIANCE_MANAGER_AGENT_ID = "697b6de8814f1038c0988f9e"
const REGULATORY_AGENT_ID = "697b6d9523e56dc88c201e54"
const POLICY_AGENT_ID = "697b6dad814f1038c0988f8e"
const FRAMEWORK_AGENT_ID = "697b6dc9c03792e039e5da59"

// TypeScript interfaces from actual test responses
interface RegulationAnalysisItem {
  regulation: string
  compliance_status: string
  gaps_identified: string[]
  recommendations: string[]
  citations: string[]
}

interface RegulatoryResult {
  regulation_analysis: RegulationAnalysisItem[]
  overall_compliance_score: number
  critical_findings: string[]
  summary: string
}

interface PolicyReview {
  policy_name?: string
  alignment_status?: string
  deviations?: string[]
  recommendations?: string[]
}

interface PolicyResult {
  policy_reviews: PolicyReview[]
  coverage_assessment: {
    coverage_score: number
    covered_areas: any[]
    gaps: string[]
  }
  critical_deviations: string[]
  summary: string
}

interface FrameworkAssessment {
  framework?: string
  maturity_level?: string
  gaps?: string[]
  recommendations?: string[]
}

interface FrameworkResult {
  framework_assessments: FrameworkAssessment[]
  overall_maturity_score: number
  critical_gaps: any[]
  prioritized_actions: any[]
  summary: string
}

interface RecentReview {
  id: string
  name: string
  date: string
  status: 'completed' | 'in-progress' | 'failed'
  score: number
}

// Screen state type
type Screen = 'dashboard' | 'progress' | 'report'

// Sub-components defined outside to prevent re-creation
function ComplianceScoreBadge({ score }: { score: number }) {
  const scorePercent = Math.round(score * 100)
  let color = 'bg-red-500'
  let textColor = 'text-red-500'

  if (scorePercent >= 80) {
    color = 'bg-green-500'
    textColor = 'text-green-500'
  } else if (scorePercent >= 60) {
    color = 'bg-amber-500'
    textColor = 'text-amber-500'
  }

  return (
    <div className="flex items-center gap-2">
      <div className={cn("w-20 h-20 rounded-full flex items-center justify-center", color)}>
        <span className="text-2xl font-bold text-white">{scorePercent}</span>
      </div>
      <span className={cn("text-sm font-medium", textColor)}>
        {scorePercent >= 80 ? 'Compliant' : scorePercent >= 60 ? 'Partial' : 'Non-Compliant'}
      </span>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'compliant' || status === 'success') {
    return <Badge className="bg-green-500 text-white">Compliant</Badge>
  }
  if (status === 'partial') {
    return <Badge className="bg-amber-500 text-white">Partial</Badge>
  }
  if (status === 'non-compliant' || status === 'error') {
    return <Badge className="bg-red-500 text-white">Non-Compliant</Badge>
  }
  return <Badge className="bg-gray-500 text-white">{status}</Badge>
}

function SeverityBadge({ severity }: { severity: 'critical' | 'high' | 'medium' | 'low' }) {
  const colors = {
    critical: 'bg-red-600 text-white',
    high: 'bg-red-500 text-white',
    medium: 'bg-amber-500 text-white',
    low: 'bg-blue-500 text-white'
  }
  return <Badge className={colors[severity]}>{severity.toUpperCase()}</Badge>
}

function FindingPanel({
  regulation,
  status,
  gaps,
  recommendations,
  citations
}: {
  regulation: string
  status: string
  gaps: string[]
  recommendations: string[]
  citations: string[]
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Card className="border-l-4 border-l-blue-600">
      <CardHeader className="cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileCheck className="w-5 h-5 text-blue-600" />
            <CardTitle className="text-lg">{regulation}</CardTitle>
            <StatusBadge status={status} />
          </div>
          {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
        <CardDescription>{gaps.length} gaps identified</CardDescription>
      </CardHeader>
      {expanded && (
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold text-sm text-gray-700 mb-2">Gaps Identified:</h4>
            <ul className="space-y-1">
              {gaps.map((gap, i) => (
                <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <span>{gap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm text-gray-700 mb-2">Recommendations:</h4>
            <ul className="space-y-1">
              {recommendations.map((rec, i) => (
                <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm text-gray-700 mb-2">Citations:</h4>
            <div className="flex flex-wrap gap-2">
              {citations.map((citation, i) => (
                <Badge key={i} variant="outline" className="text-xs">{citation}</Badge>
              ))}
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  )
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>('dashboard')
  const [assessmentName, setAssessmentName] = useState('')
  const [selectedRegulations, setSelectedRegulations] = useState<string[]>(['SOC2', 'HIPAA', 'GDPR'])
  const [selectedPolicies, setSelectedPolicies] = useState<string[]>(['Internal Policies'])
  const [selectedFrameworks, setSelectedFrameworks] = useState<string[]>(['NIST'])
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [currentTask, setCurrentTask] = useState('')

  // Response states
  const [regulatoryResponse, setRegulatoryResponse] = useState<RegulatoryResult | null>(null)
  const [policyResponse, setPolicyResponse] = useState<PolicyResult | null>(null)
  const [frameworkResponse, setFrameworkResponse] = useState<FrameworkResult | null>(null)

  const [recentReviews] = useState<RecentReview[]>([
    { id: '1', name: 'Q4 2025 Audit', date: '2025-12-15', status: 'completed', score: 85 },
    { id: '2', name: 'HIPAA Review', date: '2025-11-20', status: 'completed', score: 72 },
    { id: '3', name: 'SOC2 Type II', date: '2025-10-10', status: 'completed', score: 91 }
  ])

  const regulations = ['SOC2', 'HIPAA', 'GDPR', 'PCI-DSS']
  const policies = ['Internal Policies', 'Data Retention', 'Access Control', 'Incident Response']
  const frameworks = ['NIST', 'ISO 27001', 'CIS']

  const toggleRegulation = (reg: string) => {
    setSelectedRegulations(prev =>
      prev.includes(reg) ? prev.filter(r => r !== reg) : [...prev, reg]
    )
  }

  const togglePolicy = (policy: string) => {
    setSelectedPolicies(prev =>
      prev.includes(policy) ? prev.filter(p => p !== policy) : [...prev, policy]
    )
  }

  const toggleFramework = (framework: string) => {
    setSelectedFrameworks(prev =>
      prev.includes(framework) ? prev.filter(f => f !== framework) : [...prev, framework]
    )
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files) {
      setUploadedFiles(prev => [...prev, ...Array.from(files)])
    }
  }

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const startReview = async () => {
    if (!assessmentName.trim()) {
      setError('Please provide an assessment name')
      return
    }

    setError(null)
    setLoading(true)
    setScreen('progress')
    setProgress(0)

    try {
      // Build the review request message
      const requestMessage = `
Conduct a comprehensive compliance review with the following scope:

Assessment Name: ${assessmentName}
Regulations to review: ${selectedRegulations.join(', ')}
Internal Policies: ${selectedPolicies.join(', ')}
Frameworks: ${selectedFrameworks.join(', ')}
Documents uploaded: ${uploadedFiles.length} files

Please analyze the submitted evidence and provide a detailed compliance assessment across all selected areas.
      `.trim()

      // Simulate progress updates
      setCurrentTask('Analyzing regulatory compliance...')
      setProgress(10)

      // Call Regulatory Compliance Agent
      const regulatoryResult = await callAIAgent(requestMessage, REGULATORY_AGENT_ID)

      if (regulatoryResult.success && regulatoryResult.response.status === 'success') {
        setRegulatoryResponse(regulatoryResult.response.result as RegulatoryResult)
        setProgress(40)
      }

      setCurrentTask('Reviewing policy alignment...')

      // Call Policy Alignment Agent
      const policyResult = await callAIAgent(requestMessage, POLICY_AGENT_ID)

      if (policyResult.success && policyResult.response.result) {
        setPolicyResponse(policyResult.response.result as PolicyResult)
        setProgress(70)
      }

      setCurrentTask('Assessing framework controls...')

      // Call Framework Assessment Agent
      const frameworkResult = await callAIAgent(requestMessage, FRAMEWORK_AGENT_ID)

      if (frameworkResult.success && frameworkResult.response.result) {
        setFrameworkResponse(frameworkResult.response.result as FrameworkResult)
        setProgress(100)
      }

      setCurrentTask('Review complete!')

      // Wait a moment before showing report
      setTimeout(() => {
        setScreen('report')
        setLoading(false)
      }, 1000)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete review')
      setLoading(false)
      setScreen('dashboard')
    }
  }

  const calculateOverallScore = () => {
    const scores: number[] = []
    if (regulatoryResponse) scores.push(regulatoryResponse.overall_compliance_score)
    if (policyResponse) scores.push(policyResponse.coverage_assessment.coverage_score)
    if (frameworkResponse) scores.push(frameworkResponse.overall_maturity_score)

    return scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0
  }

  const exportReport = () => {
    // In a real app, this would generate a PDF/CSV
    const reportData = {
      assessment_name: assessmentName,
      overall_score: calculateOverallScore(),
      regulatory: regulatoryResponse,
      policy: policyResponse,
      framework: frameworkResponse,
      timestamp: new Date().toISOString()
    }

    const dataStr = JSON.stringify(reportData, null, 2)
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr)
    const exportFileDefaultName = `compliance-report-${assessmentName.replace(/\s+/g, '-')}.json`

    const linkElement = document.createElement('a')
    linkElement.setAttribute('href', dataUri)
    linkElement.setAttribute('download', exportFileDefaultName)
    linkElement.click()
  }

  // Dashboard Screen
  if (screen === 'dashboard') {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-gradient-to-r from-blue-900 to-blue-700 text-white py-6 px-8 shadow-lg">
          <div className="max-w-7xl mx-auto flex items-center gap-3">
            <Shield className="w-8 h-8" />
            <div>
              <h1 className="text-3xl font-bold">Security & Compliance Review Hub</h1>
              <p className="text-blue-200 text-sm">Comprehensive compliance assessment platform</p>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto p-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left column - Configuration */}
            <div className="lg:col-span-2 space-y-6">
              {/* Assessment Name */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-600" />
                    Assessment Configuration
                  </CardTitle>
                  <CardDescription>Configure your compliance review scope</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="assessment-name">Assessment Name</Label>
                    <Input
                      id="assessment-name"
                      placeholder="e.g., Q1 2026 Compliance Review"
                      value={assessmentName}
                      onChange={(e) => setAssessmentName(e.target.value)}
                      className="mt-2"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Review Scope Selector */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5 text-blue-600" />
                    Review Scope
                  </CardTitle>
                  <CardDescription>Select compliance areas to assess</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Regulations */}
                  <div>
                    <h3 className="font-semibold text-sm text-gray-700 mb-3">Regulatory Compliance</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {regulations.map(reg => (
                        <div key={reg} className="flex items-center space-x-2">
                          <Checkbox
                            id={`reg-${reg}`}
                            checked={selectedRegulations.includes(reg)}
                            onCheckedChange={() => toggleRegulation(reg)}
                          />
                          <label
                            htmlFor={`reg-${reg}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                          >
                            {reg}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  {/* Internal Policies */}
                  <div>
                    <h3 className="font-semibold text-sm text-gray-700 mb-3">Internal Policies</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {policies.map(policy => (
                        <div key={policy} className="flex items-center space-x-2">
                          <Checkbox
                            id={`policy-${policy}`}
                            checked={selectedPolicies.includes(policy)}
                            onCheckedChange={() => togglePolicy(policy)}
                          />
                          <label
                            htmlFor={`policy-${policy}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                          >
                            {policy}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  {/* Frameworks */}
                  <div>
                    <h3 className="font-semibold text-sm text-gray-700 mb-3">Framework Standards</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {frameworks.map(framework => (
                        <div key={framework} className="flex items-center space-x-2">
                          <Checkbox
                            id={`framework-${framework}`}
                            checked={selectedFrameworks.includes(framework)}
                            onCheckedChange={() => toggleFramework(framework)}
                          />
                          <label
                            htmlFor={`framework-${framework}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                          >
                            {framework}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Document Upload */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="w-5 h-5 text-blue-600" />
                    Evidence Documents
                  </CardTitle>
                  <CardDescription>Upload security policies, audit logs, and evidence files</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                    <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-sm text-gray-600 mb-2">Drag and drop files here, or click to browse</p>
                    <Input
                      type="file"
                      multiple
                      onChange={handleFileUpload}
                      className="max-w-xs mx-auto"
                    />
                  </div>

                  {uploadedFiles.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <h4 className="text-sm font-semibold text-gray-700">Uploaded Files:</h4>
                      {uploadedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-blue-600" />
                            <span className="text-sm text-gray-700">{file.name}</span>
                            <Badge variant="outline" className="text-xs">
                              {file.type.split('/')[1]?.toUpperCase() || 'FILE'}
                            </Badge>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(index)}
                          >
                            <XCircle className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
                <CardFooter>
                  <Button
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                    size="lg"
                    onClick={startReview}
                    disabled={!assessmentName.trim()}
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Start Compliance Review
                  </Button>
                </CardFooter>
              </Card>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Right column - Recent Reviews */}
            <div>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-blue-600" />
                    Recent Reviews
                  </CardTitle>
                  <CardDescription>Past compliance assessments</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[600px]">
                    <div className="space-y-3">
                      {recentReviews.map(review => (
                        <Card key={review.id} className="border-l-4 border-l-blue-600">
                          <CardHeader className="p-4">
                            <div className="flex items-start justify-between">
                              <div>
                                <CardTitle className="text-sm">{review.name}</CardTitle>
                                <CardDescription className="text-xs">{review.date}</CardDescription>
                              </div>
                              <Badge
                                className={cn(
                                  review.status === 'completed' && 'bg-green-500',
                                  review.status === 'in-progress' && 'bg-amber-500',
                                  review.status === 'failed' && 'bg-red-500'
                                )}
                              >
                                {review.status}
                              </Badge>
                            </div>
                            <div className="mt-2">
                              <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                                <span>Compliance Score</span>
                                <span className="font-semibold">{review.score}%</span>
                              </div>
                              <Progress value={review.score} className="h-2" />
                            </div>
                          </CardHeader>
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Progress Screen
  if (screen === 'progress') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <BarChart className="w-6 h-6 text-blue-600" />
              Review in Progress
            </CardTitle>
            <CardDescription>Analyzing compliance across all selected areas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Overall Progress */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Overall Progress</span>
                <span className="text-sm font-semibold text-blue-600">{progress}%</span>
              </div>
              <Progress value={progress} className="h-3" />
            </div>

            <div className="text-center py-4">
              <p className="text-gray-600 flex items-center justify-center gap-2">
                <Clock className="w-5 h-5 animate-pulse text-blue-600" />
                {currentTask}
              </p>
            </div>

            {/* Category Status Cards */}
            <div className="grid grid-cols-3 gap-4">
              <Card className={cn(
                "border-2",
                progress >= 40 ? "border-green-500" : "border-gray-300"
              )}>
                <CardContent className="p-4 text-center">
                  <Shield className={cn(
                    "w-8 h-8 mx-auto mb-2",
                    progress >= 40 ? "text-green-500" : "text-gray-400"
                  )} />
                  <p className="text-xs font-medium text-gray-700">Regulatory</p>
                  {progress >= 40 && (
                    <CheckCircle className="w-5 h-5 text-green-500 mx-auto mt-1" />
                  )}
                </CardContent>
              </Card>

              <Card className={cn(
                "border-2",
                progress >= 70 ? "border-green-500" : "border-gray-300"
              )}>
                <CardContent className="p-4 text-center">
                  <FileCheck className={cn(
                    "w-8 h-8 mx-auto mb-2",
                    progress >= 70 ? "text-green-500" : "text-gray-400"
                  )} />
                  <p className="text-xs font-medium text-gray-700">Policy</p>
                  {progress >= 70 && (
                    <CheckCircle className="w-5 h-5 text-green-500 mx-auto mt-1" />
                  )}
                </CardContent>
              </Card>

              <Card className={cn(
                "border-2",
                progress >= 100 ? "border-green-500" : "border-gray-300"
              )}>
                <CardContent className="p-4 text-center">
                  <Settings className={cn(
                    "w-8 h-8 mx-auto mb-2",
                    progress >= 100 ? "text-green-500" : "text-gray-400"
                  )} />
                  <p className="text-xs font-medium text-gray-700">Framework</p>
                  {progress >= 100 && (
                    <CheckCircle className="w-5 h-5 text-green-500 mx-auto mt-1" />
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Live Findings Preview */}
            {regulatoryResponse && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-blue-900 mb-2">Live Findings:</h3>
                <ul className="space-y-1 text-xs text-blue-800">
                  {regulatoryResponse.critical_findings.slice(0, 3).map((finding, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                      <span>{finding}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // Report Screen
  const overallScore = calculateOverallScore()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-900 to-blue-700 text-white py-6 px-8 shadow-lg">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8" />
              <div>
                <h1 className="text-3xl font-bold">Compliance Report</h1>
                <p className="text-blue-200 text-sm">{assessmentName}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="bg-white text-blue-900 hover:bg-blue-50"
                onClick={() => setScreen('dashboard')}
              >
                New Review
              </Button>
              <Button
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={exportReport}
              >
                <Download className="w-4 h-4 mr-2" />
                Export Report
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-8">
        {/* Compliance Score Header */}
        <Card className="mb-6 border-2 border-blue-600">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Overall Compliance Score</h2>
                <ComplianceScoreBadge score={overallScore} />
              </div>

              <div className="grid grid-cols-3 gap-6 text-center">
                {regulatoryResponse && (
                  <div>
                    <p className="text-sm text-gray-600">Regulatory</p>
                    <p className="text-2xl font-bold text-blue-900">
                      {Math.round(regulatoryResponse.overall_compliance_score * 100)}%
                    </p>
                  </div>
                )}
                {policyResponse && (
                  <div>
                    <p className="text-sm text-gray-600">Policy</p>
                    <p className="text-2xl font-bold text-blue-900">
                      {Math.round(policyResponse.coverage_assessment.coverage_score * 100)}%
                    </p>
                  </div>
                )}
                {frameworkResponse && (
                  <div>
                    <p className="text-sm text-gray-600">Framework</p>
                    <p className="text-2xl font-bold text-blue-900">
                      {Math.round(frameworkResponse.overall_maturity_score * 100)}%
                    </p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Executive Summary */}
        {regulatoryResponse && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Executive Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 leading-relaxed">{regulatoryResponse.summary}</p>
            </CardContent>
          </Card>
        )}

        {/* Category Tabs */}
        <Tabs defaultValue="regulatory" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="regulatory">Regulatory Compliance</TabsTrigger>
            <TabsTrigger value="policy">Internal Policy</TabsTrigger>
            <TabsTrigger value="framework">Framework Standards</TabsTrigger>
          </TabsList>

          {/* Regulatory Tab */}
          <TabsContent value="regulatory" className="space-y-4">
            {regulatoryResponse ? (
              <>
                {regulatoryResponse.regulation_analysis.map((item, index) => (
                  <FindingPanel
                    key={index}
                    regulation={item.regulation}
                    status={item.compliance_status}
                    gaps={item.gaps_identified}
                    recommendations={item.recommendations}
                    citations={item.citations}
                  />
                ))}

                {/* Critical Findings */}
                {regulatoryResponse.critical_findings.length > 0 && (
                  <Card className="border-2 border-red-500 bg-red-50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-red-900">
                        <AlertTriangle className="w-5 h-5" />
                        Critical Findings
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {regulatoryResponse.critical_findings.map((finding, i) => (
                          <li key={i} className="flex items-start gap-2 text-red-800">
                            <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                            <span>{finding}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  No regulatory compliance data available
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Policy Tab */}
          <TabsContent value="policy" className="space-y-4">
            {policyResponse ? (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle>Coverage Assessment</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Coverage Score</span>
                        <span className="text-lg font-bold text-blue-900">
                          {Math.round(policyResponse.coverage_assessment.coverage_score * 100)}%
                        </span>
                      </div>
                      <Progress value={policyResponse.coverage_assessment.coverage_score * 100} />
                    </div>

                    {policyResponse.coverage_assessment.gaps.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-sm text-gray-700 mb-2">Identified Gaps:</h4>
                        <ul className="space-y-1">
                          {policyResponse.coverage_assessment.gaps.map((gap, i) => (
                            <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                              <XCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                              <span>{gap}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {policyResponse.critical_deviations.length > 0 && (
                  <Card className="border-2 border-amber-500 bg-amber-50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-amber-900">
                        <AlertTriangle className="w-5 h-5" />
                        Critical Deviations
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {policyResponse.critical_deviations.map((deviation, i) => (
                          <li key={i} className="flex items-start gap-2 text-amber-800">
                            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                            <span>{deviation}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle>Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700">{policyResponse.summary}</p>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  No policy alignment data available
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Framework Tab */}
          <TabsContent value="framework" className="space-y-4">
            {frameworkResponse ? (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle>Overall Maturity Score</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Maturity Level</span>
                      <span className="text-lg font-bold text-blue-900">
                        {Math.round(frameworkResponse.overall_maturity_score * 100)}%
                      </span>
                    </div>
                    <Progress value={frameworkResponse.overall_maturity_score * 100} />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700">{frameworkResponse.summary}</p>
                  </CardContent>
                </Card>

                {frameworkResponse.framework_assessments.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Framework Assessments</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-600 text-sm">
                        {frameworkResponse.framework_assessments.length} framework(s) assessed
                      </p>
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  No framework assessment data available
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
