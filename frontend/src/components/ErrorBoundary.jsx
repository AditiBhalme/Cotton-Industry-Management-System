import { Component } from "react";
import "../styles/error-boundary.css";

class ErrorBoundary extends Component {

  constructor(props) {

    super(props);

    this.state = {

      hasError: false

    };

  }

  static getDerivedStateFromError() {

    return {

      hasError: true

    };

  }

  componentDidCatch() {

    console.error(
      "An unexpected application rendering error occurred."
    );

  }

  handleReload = () => {

    window.location.reload();

  };

  render() {

    if (this.state.hasError) {

      return (

        <div className="application-error-page">

          <div className="application-error-card">

            <h1>Something went wrong</h1>

            <p>
              An unexpected error occurred while
              loading the application.
            </p>

            <p>
              Please reload the application to continue.
            </p>

            <button
              type="button"
              className="primary-button"
              onClick={this.handleReload}
            >

              Reload Application

            </button>

          </div>

        </div>

      );

    }

    return this.props.children;

  }

}

export default ErrorBoundary;